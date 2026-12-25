import type { Prisma } from "@prisma/client";
import prisma from "../../../config/prisma.js";
import { canAccessGroup, getDataAccess } from "../../../utils/admin/securities/dataAccess.js";
import { fieldError } from "../../../utils/apiError.js";
import { httpError } from "../../../utils/httpError.js";
import {
  PAN_PATTERN,
  type OrganisationInput,
} from "../../../validations/pos/admin/organisation.validation.js";

const ENTITY_TYPE = "ORGANISATION";
const ACTIVITY_LIMIT = 10;
export const MAX_LOGO_BYTES = 500 * 1024;

type Change = { field: string; before: string | null; after: string | null };
type LogoType = "image/png" | "image/jpeg";

/**
 * The organisation always comes from the signed-in user, never from the
 * request, so one organisation can not reach another's profile.
 */
const ownOrganisationId = async (userId: number, forEditing: boolean): Promise<number> => {
  const [user, access] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { organizationGroupId: true },
    }),
    getDataAccess(userId),
  ]);
  const id = user.organizationGroupId;
  const allowed =
    canAccessGroup(access, id) || (!forEditing && access.memberGroupIds.includes(id));
  if (!allowed) throw httpError(403, "You do not have access to this organisation");
  return id;
};

const panOf = (gstin: string) => gstin.slice(2, 12);

const gstinsOf = (db: Prisma.TransactionClient, organizationGroupId: number) =>
  db.gSTIN.findMany({
    where: { organizationUnit: { organizationGroupId } },
    select: {
      id: true,
      gstin: true,
      state: true,
      registrationType: true,
      status: true,
      _count: { select: { businessLocations: true } },
    },
    orderBy: { id: "asc" },
  });

const isIdentityLocked = (pan: string, gstins: { gstin: string }[]) =>
  gstins.length > 0 && gstins.every(({ gstin }) => panOf(gstin) === pan);

const logActivity = async (
  tx: Prisma.TransactionClient,
  userId: number,
  organizationGroupId: number,
  description: string,
  changes: Change[],
) => {
  const user = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: { name: true },
  });
  await tx.auditLog.create({
    data: {
      level: "SUCCESS",
      action: "UPDATE",
      module: "POS Organisation",
      userId,
      userName: user.name,
      description,
      organizationGroupId,
      entityType: ENTITY_TYPE,
      entityId: organizationGroupId,
      changes,
    },
  });
};

export const getOrganisation = async (userId: number) => {
  const id = await ownOrganisationId(userId, false);
  const [group, gstins, activeStores, activity] = await Promise.all([
    prisma.organizationGroup.findUniqueOrThrow({
      where: { id },
      include: { logo: { select: { updatedAt: true } } },
    }),
    gstinsOf(prisma, id),
    prisma.businessLocation.count({
      where: {
        parentOrganizationUnit: { organizationGroupId: id },
        locationType: "STORE",
        status: "ACTIVE",
      },
    }),
    prisma.auditLog.findMany({
      where: { organizationGroupId: id, entityType: ENTITY_TYPE, entityId: id },
      select: { id: true, userName: true, description: true, changes: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: ACTIVITY_LIMIT,
    }),
  ]);

  return {
    legalName: group.companyName,
    tradeName: group.tradeName,
    pan: group.panNumber,
    contactEmail: group.email,
    contactPhone: group.phoneNumber,
    financialYearStartMonth: group.financialYearStartMonth,
    // An address entered in the ERP is one text; it is split when saved here
    addressLine1: group.addressLine1 ?? group.address,
    addressLine2: group.addressLine2,
    city: group.city,
    state: group.state,
    pinCode: group.pinCode,
    timeZone: "Asia/Kolkata",
    currency: "INR",
    createdAt: group.createdAt,
    logoUpdatedAt: group.logo?.updatedAt ?? null,
    planName: group.planName,
    storeLimit: group.storeLimit,
    activeStores,
    /** Legal name and PAN can not change once a matching GSTIN is registered */
    identityLocked: isIdentityLocked(group.panNumber, gstins),
    /** Stores may only be added when this is true */
    profileComplete:
      Boolean(group.companyName && group.addressLine1 && group.city && group.state) &&
      PAN_PATTERN.test(group.panNumber) &&
      /^[1-9]\d{5}$/.test(group.pinCode),
    gstins: gstins.map(({ _count, ...gstin }) => ({
      ...gstin,
      locationCount: _count.businessLocations,
    })),
    activity,
  };
};

export const updateOrganisation = async (userId: number, input: OrganisationInput) => {
  const id = await ownOrganisationId(userId, true);

  await prisma.$transaction(async (tx) => {
    // Locks the row, so that two people saving at once are recorded in order
    await tx.$queryRaw`SELECT id FROM "organization"."OrganizationGroup" WHERE id = ${id} FOR UPDATE`;
    const saved = await tx.organizationGroup.findUniqueOrThrow({ where: { id } });
    const gstins = await gstinsOf(tx, id);

    if (input.pan !== saved.panNumber) {
      const other = gstins.find(({ gstin }) => panOf(gstin) !== input.pan);
      if (other) {
        throw fieldError("pan", `PAN must match characters 3 to 12 of GSTIN ${other.gstin}`);
      }
    }
    if (input.legalName !== saved.companyName && isIdentityLocked(saved.panNumber, gstins)) {
      throw fieldError(
        "legalName",
        "Legal name can not be changed after a GSTIN is registered",
      );
    }

    const fields: [string, string | number | null, string | number | null][] = [
      ["Legal name", saved.companyName, input.legalName],
      ["Trade name", saved.tradeName, input.tradeName],
      ["PAN", saved.panNumber, input.pan],
      ["Contact email", saved.email, input.contactEmail],
      ["Contact phone", saved.phoneNumber, input.contactPhone],
      ["Financial year start", saved.financialYearStartMonth, input.financialYearStartMonth],
      ["Address line 1", saved.addressLine1, input.addressLine1],
      ["Address line 2", saved.addressLine2, input.addressLine2],
      ["City", saved.city, input.city],
      ["State", saved.state, input.state],
      ["PIN code", saved.pinCode, input.pinCode],
    ];
    const text = (value: string | number | null) => (value === null ? null : String(value));
    const changes = fields
      .filter(([, before, after]) => before !== after)
      .map(([field, before, after]) => ({ field, before: text(before), after: text(after) }));
    if (changes.length === 0) return;

    await tx.organizationGroup.update({
      where: { id },
      data: {
        companyName: input.legalName,
        tradeName: input.tradeName,
        panNumber: input.pan,
        email: input.contactEmail,
        phoneNumber: input.contactPhone,
        financialYearStartMonth: input.financialYearStartMonth,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2,
        city: input.city,
        state: input.state,
        pinCode: input.pinCode,
        // The ERP screen shows the address as one text
        address: [input.addressLine1, input.addressLine2, input.city].filter(Boolean).join(", "),
      },
    });
    const names = changes.map(({ field }) => field.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()));
    await logActivity(tx, userId, id, `Changed ${names.join(", ")}`, changes);
  });

  return getOrganisation(userId);
};

/** Reads the type from the file itself; the name and header can be wrong. */
const logoTypeOf = (data: Buffer): LogoType | null => {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  return data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? "image/jpeg" : null;
};

export const saveLogo = async (userId: number, body: unknown) => {
  const id = await ownOrganisationId(userId, true);
  const contentType = Buffer.isBuffer(body) ? logoTypeOf(body) : null;
  if (!Buffer.isBuffer(body) || !contentType) {
    throw fieldError("logo", "Logo must be a PNG or JPG image");
  }

  const logo = { contentType, data: new Uint8Array(body) };
  await prisma.$transaction(async (tx) => {
    await tx.organizationLogo.upsert({
      where: { organizationGroupId: id },
      create: { organizationGroupId: id, ...logo },
      update: logo,
    });
    await logActivity(tx, userId, id, "Uploaded a logo", []);
  });
};

export const getLogo = async (userId: number) => {
  const id = await ownOrganisationId(userId, false);
  const logo = await prisma.organizationLogo.findUnique({ where: { organizationGroupId: id } });
  if (!logo) throw httpError(404, "No logo has been uploaded");
  return logo;
};
