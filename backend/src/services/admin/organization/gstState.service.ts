import prisma from "../../../config/prisma.js";
import { getDataAccess, unitWhere } from "../../../utils/admin/securities/dataAccess.js";

// GST states are shared, but stores and GSTINs shown with them are not
const accessibleUnit = async (userId: number) => ({
  is: unitWhere(await getDataAccess(userId)),
});

export interface GstStateRow {
  id: number;
  code: string;          // serial number, e.g. "01" — display/ordering only
  isoCode: string;        // "KA" — matches BusinessLocation.state
  name: string;           // "Karnataka" — matches GSTIN.state
  igstEnabled: boolean;    // stored config toggle, not derived
  cgstSgstEnabled: boolean; // stored config toggle, not derived
  hasSEZ: boolean;
  linkedStores: number;
  activeGstins: number;
  updatedAt: Date;
  createdBy: string; // user name, for the "CREATED BY" column
}

export interface GstStateStats {
  totalStates: number;
  activeGstins: number;
  igstEnabled: number;
  statesWithSEZ: number;
}

// ── Table rows ──────────────────────────────────────────────
export async function getGstStateTable(userId: number): Promise<GstStateRow[]> {
  const unit = await accessibleUnit(userId);
  const states = await prisma.gstState.findMany({
    orderBy: { code: "asc" },
    include: { createdBy: { select: { name: true } } },
  });

  const rows = await Promise.all(
    states.map(async (state) => {
      const [linkedStores, activeGstins, sezGstinCount] = await Promise.all([
        prisma.businessLocation.count({
          where: { state: state.isoCode, parentOrganizationUnit: unit },
        }),
        prisma.gSTIN.count({
          where: { organizationUnit: unit, state: state.name, status: "VERIFIED" },
        }),
        prisma.gSTIN.count({
          where: { organizationUnit: unit, state: state.name, registrationType: "SEZ" }, // fixed
        }),
      ]);

      return {
        id: state.id,
        code: state.code,
        isoCode: state.isoCode,
        name: state.name,
        igstEnabled: state.igstEnabled,
        cgstSgstEnabled: state.cgstSgstEnabled,
        hasSEZ: sezGstinCount > 0,
        linkedStores,
        activeGstins,
        updatedAt: state.updatedAt,
        createdBy: state.createdBy.name,
      };
    })
  );

  return rows;
}

// ── Top stat cards ──────────────────────────────────────────
export async function getGstStateStats(userId: number): Promise<GstStateStats> {
  const unit = await accessibleUnit(userId);
  const [totalStates, activeGstins, igstEnabled] = await Promise.all([
    prisma.gstState.count(),
    prisma.gSTIN.count({ where: { status: "VERIFIED", organizationUnit: unit } }),
    prisma.gstState.count({ where: { igstEnabled: true } }),
  ]);

  const statesWithSEZGstins = await prisma.gSTIN.groupBy({
    by: ['state'],
    where: { registrationType: 'SEZ', organizationUnit: unit },
  });

  return {
    totalStates,
    activeGstins,
    igstEnabled,
    statesWithSEZ: statesWithSEZGstins.length,
  };
}

// ── Lightweight options for dropdowns ─────────────────────────
export async function getGstStateOptions() {
  return prisma.gstState.findMany({
    select: { id: true, code: true, isoCode: true, name: true },
    orderBy: { code: "asc" },
  });
}

// ── Single state (edit view) ──────────────────────────────────
export async function getGstStateById(id: number, userId: number): Promise<GstStateRow | null> {
  const unit = await accessibleUnit(userId);
  const state = await prisma.gstState.findUnique({
    where: { id },
    include: { createdBy: { select: { name: true } } },
  });

  if (!state) return null;

  const [linkedStores, activeGstins, sezGstinCount] = await Promise.all([
    prisma.businessLocation.count({
      where: { state: state.isoCode, parentOrganizationUnit: unit },
    }),
    prisma.gSTIN.count({
      where: { organizationUnit: unit, state: state.name, status: "VERIFIED" },
    }),
    prisma.gSTIN.count({
      where: { organizationUnit: unit, state: state.name, registrationType: "SEZ" },
    }),
  ]);

  return {
    id: state.id,
    code: state.code,
    isoCode: state.isoCode,
    name: state.name,
    igstEnabled: state.igstEnabled,
    cgstSgstEnabled: state.cgstSgstEnabled,
    hasSEZ: sezGstinCount > 0,
    linkedStores,
    activeGstins,
    updatedAt: state.updatedAt,
    createdBy: state.createdBy.name,
  };
}

export async function getLinkedStoresByState(stateId: number, userId: number) {
  const unit = await accessibleUnit(userId);
  const state = await prisma.gstState.findUnique({ where: { id: stateId } });
  if (!state) return [];

  const locations = await prisma.businessLocation.findMany({
    where: { state: state.isoCode, parentOrganizationUnit: unit },
    include: { parentOrganizationUnit: { select: { organizationUnit: true } } },
    orderBy: { locationName: "asc" },
  });

  return locations.map((loc) => ({
    id: loc.id,
    label: `${loc.parentOrganizationUnit.organizationUnit} - ${loc.locationName}`,
  }));
}
// ── Update a single state's config (edit view) ────────────────
export interface UpdateGstStateInput {
  igstEnabled?: boolean;
  cgstSgstEnabled?: boolean;
  updatedById: number;
}

export async function updateGstState(id: number, input: UpdateGstStateInput) {
  return prisma.gstState.update({
    where: { id },
    data: {
      igstEnabled: input.igstEnabled,
      cgstSgstEnabled: input.cgstSgstEnabled,
      updatedById: input.updatedById,
    },
  });
}