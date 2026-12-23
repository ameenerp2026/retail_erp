import prisma from "../../../config/prisma.js";
import { getDataAccess, unitWhere } from "../../../utils/admin/securities/dataAccess.js";

// GST states are shared, but stores and GSTINs shown with them are not
const accessibleUnit = async (userId: number) => ({
  is: unitWhere(await getDataAccess(userId)),
});

/**
 * Union Territories without a legislature levy CGST + UTGST (not SGST).
 * Delhi (07), Puducherry (34), and Jammu & Kashmir (01) have legislatures.
 */
export const UT_WITHOUT_LEGISLATURE_CODES = new Set(["04", "26", "31", "35", "38"]);

/**
 * Official CBIC GST State/UT master list.
 */
export const CANONICAL_GST_STATES: {
  code: string;
  isoCode: string;
  name: string;
}[] = [
  { code: "01", isoCode: "JK", name: "Jammu & Kashmir" },
  { code: "02", isoCode: "HP", name: "Himachal Pradesh" },
  { code: "03", isoCode: "PB", name: "Punjab" },
  { code: "04", isoCode: "CH", name: "Chandigarh" },
  { code: "05", isoCode: "UK", name: "Uttarakhand" },
  { code: "06", isoCode: "HR", name: "Haryana" },
  { code: "07", isoCode: "DL", name: "Delhi" },
  { code: "08", isoCode: "RJ", name: "Rajasthan" },
  { code: "09", isoCode: "UP", name: "Uttar Pradesh" },
  { code: "10", isoCode: "BR", name: "Bihar" },
  { code: "11", isoCode: "SK", name: "Sikkim" },
  { code: "12", isoCode: "AR", name: "Arunachal Pradesh" },
  { code: "13", isoCode: "NL", name: "Nagaland" },
  { code: "14", isoCode: "MN", name: "Manipur" },
  { code: "15", isoCode: "MZ", name: "Mizoram" },
  { code: "16", isoCode: "TR", name: "Tripura" },
  { code: "17", isoCode: "ML", name: "Meghalaya" },
  { code: "18", isoCode: "AS", name: "Assam" },
  { code: "19", isoCode: "WB", name: "West Bengal" },
  { code: "20", isoCode: "JH", name: "Jharkhand" },
  { code: "21", isoCode: "OD", name: "Odisha" },
  { code: "22", isoCode: "CG", name: "Chhattisgarh" },
  { code: "23", isoCode: "MP", name: "Madhya Pradesh" },
  { code: "24", isoCode: "GJ", name: "Gujarat" },
  { code: "26", isoCode: "DN", name: "Dadra and Nagar Haveli and Daman and Diu" },
  { code: "27", isoCode: "MH", name: "Maharashtra" },
  { code: "29", isoCode: "KA", name: "Karnataka" },
  { code: "30", isoCode: "GA", name: "Goa" },
  { code: "31", isoCode: "LD", name: "Lakshadweep" },
  { code: "32", isoCode: "KL", name: "Kerala" },
  { code: "33", isoCode: "TN", name: "Tamil Nadu" },
  { code: "34", isoCode: "PY", name: "Puducherry" },
  { code: "35", isoCode: "AN", name: "Andaman and Nicobar Islands" },
  { code: "36", isoCode: "TS", name: "Telangana" },
  { code: "37", isoCode: "AP", name: "Andhra Pradesh" },
  { code: "38", isoCode: "LA", name: "Ladakh" },
  { code: "97", isoCode: "OT", name: "Other Territory" },
];

export interface GstStateRow {
  id: number;
  code: string;
  isoCode: string;
  name: string;
  igstEnabled: boolean;
  cgstSgstEnabled: boolean;
  hasSEZ: boolean;
  linkedStores: number;
  activeGstins: number;
  updatedAt: Date;
  createdBy: string;
}

export interface GstStateStats {
  totalStates: number;
  activeGstins: number;
  igstEnabled: number;
  statesWithSEZ: number;
}

function getStateNameAliases(name: string): string[] {
  const aliases = new Set<string>([name]);
  if (name.includes(" & ")) {
    aliases.add(name.replace(/ & /g, " and "));
  }
  if (name.includes(" and ")) {
    aliases.add(name.replace(/ and /g, " & "));
  }
  return Array.from(aliases);
}

function formatDisplayStateName(code: string, name: string): string {
  if (code === "01") return "Jammu & Kashmir";
  return name;
}

function getEffectiveCgstSgst(code: string, cgstSgstEnabled: boolean): boolean {
  if (UT_WITHOUT_LEGISLATURE_CODES.has(code)) return false;
  return cgstSgstEnabled;
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '""';
  const str = typeof value === "boolean" ? (value ? "Yes" : "No") : String(value);
  return `"${str.replace(/"/g, '""')}"`;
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
      const displayName = formatDisplayStateName(state.code, state.name);
      const nameAliases = getStateNameAliases(displayName);
      const locationMatches = Array.from(new Set([state.isoCode, ...nameAliases]));

      const [linkedStores, activeGstins, sezGstinCount] = await Promise.all([
        prisma.businessLocation.count({
          where: { state: { in: locationMatches }, parentOrganizationUnit: unit },
        }),
        prisma.gSTIN.count({
          where: { organizationUnit: unit, state: { in: nameAliases }, status: "VERIFIED" },
        }),
        prisma.gSTIN.count({
          where: { organizationUnit: unit, state: { in: nameAliases }, registrationType: "SEZ" },
        }),
      ]);

      return {
        id: state.id,
        code: state.code,
        isoCode: state.isoCode,
        name: displayName,
        igstEnabled: state.igstEnabled,
        cgstSgstEnabled: getEffectiveCgstSgst(state.code, state.cgstSgstEnabled),
        hasSEZ: sezGstinCount > 0,
        linkedStores,
        activeGstins,
        updatedAt: state.updatedAt,
        createdBy: state.createdBy.name,
      };
    }),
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
    by: ["state"],
    where: { registrationType: "SEZ", organizationUnit: unit },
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
  const options = await prisma.gstState.findMany({
    select: { id: true, code: true, isoCode: true, name: true },
    orderBy: { code: "asc" },
  });

  return options.map((opt) => ({
    ...opt,
    name: formatDisplayStateName(opt.code, opt.name),
  }));
}

// ── Single state (edit view) ──────────────────────────────────
export async function getGstStateById(id: number, userId: number): Promise<GstStateRow | null> {
  const unit = await accessibleUnit(userId);
  const state = await prisma.gstState.findUnique({
    where: { id },
    include: { createdBy: { select: { name: true } } },
  });

  if (!state) return null;

  const displayName = formatDisplayStateName(state.code, state.name);
  const nameAliases = getStateNameAliases(displayName);
  const locationMatches = Array.from(new Set([state.isoCode, ...nameAliases]));

  const [linkedStores, activeGstins, sezGstinCount] = await Promise.all([
    prisma.businessLocation.count({
      where: { state: { in: locationMatches }, parentOrganizationUnit: unit },
    }),
    prisma.gSTIN.count({
      where: { organizationUnit: unit, state: { in: nameAliases }, status: "VERIFIED" },
    }),
    prisma.gSTIN.count({
      where: { organizationUnit: unit, state: { in: nameAliases }, registrationType: "SEZ" },
    }),
  ]);

  return {
    id: state.id,
    code: state.code,
    isoCode: state.isoCode,
    name: displayName,
    igstEnabled: state.igstEnabled,
    cgstSgstEnabled: getEffectiveCgstSgst(state.code, state.cgstSgstEnabled),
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

  const displayName = formatDisplayStateName(state.code, state.name);
  const nameAliases = getStateNameAliases(displayName);
  const locationMatches = Array.from(new Set([state.isoCode, ...nameAliases]));

  const locations = await prisma.businessLocation.findMany({
    where: { state: { in: locationMatches }, parentOrganizationUnit: unit },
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
  const existing = await prisma.gstState.findUnique({ where: { id } });
  if (!existing) {
    const err = new Error("GST state not found.") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (
    input.cgstSgstEnabled === true &&
    UT_WITHOUT_LEGISLATURE_CODES.has(existing.code)
  ) {
    const err = new Error(
      "Union Territories without a legislature levy CGST + UTGST, not CGST + SGST.",
    ) as Error & { statusCode?: number };
    err.statusCode = 400;
    throw err;
  }

  const data: {
    igstEnabled?: boolean;
    cgstSgstEnabled?: boolean;
    updatedById: number;
  } = { updatedById: input.updatedById };

  if (typeof input.igstEnabled === "boolean") {
    data.igstEnabled = input.igstEnabled;
  }
  if (typeof input.cgstSgstEnabled === "boolean") {
    data.cgstSgstEnabled = input.cgstSgstEnabled;
  }

  const updated = await prisma.gstState.update({
    where: { id },
    data,
  });

  return {
    ...updated,
    name: formatDisplayStateName(updated.code, updated.name),
    cgstSgstEnabled: getEffectiveCgstSgst(updated.code, updated.cgstSgstEnabled),
  };
}

// ── Sync canonical GST states into DB ─────────────────────────
export async function syncGstStates(userId: number) {
  const unit = await accessibleUnit(userId);
  const sezGstins = await prisma.gSTIN.groupBy({
    by: ["state"],
    where: { registrationType: "SEZ", organizationUnit: unit },
  });
  const sezStateNames = new Set(
    sezGstins.map((g) => g.state.trim().toLowerCase()),
  );

  let synced = 0;
  for (const state of CANONICAL_GST_STATES) {
    const nameAliases = getStateNameAliases(state.name).map((n) => n.toLowerCase());
    const hasSEZ = nameAliases.some((alias) => sezStateNames.has(alias));
    const isUtWithoutLegislature = UT_WITHOUT_LEGISLATURE_CODES.has(state.code);

    await prisma.gstState.upsert({
      where: { code: state.code },
      update: {
        isoCode: state.isoCode,
        name: state.name,
        hasSEZ,
        ...(isUtWithoutLegislature ? { cgstSgstEnabled: false } : {}),
        updatedById: userId,
      },
      create: {
        code: state.code,
        isoCode: state.isoCode,
        name: state.name,
        igstEnabled: true,
        cgstSgstEnabled: !isUtWithoutLegislature,
        hasSEZ,
        createdById: userId,
        updatedById: userId,
      },
    });
    synced += 1;
  }

  const [states, stats] = await Promise.all([
    getGstStateTable(userId),
    getGstStateStats(userId),
  ]);

  return {
    synced,
    lastSyncedAt: new Date().toISOString(),
    states,
    stats,
  };
}

// ── Export GST states as CSV ──────────────────────────────────
export async function exportGstStatesCsv(userId: number): Promise<string> {
  const rows = await getGstStateTable(userId);
  const headers = [
    "Code",
    "ISO Code",
    "State Name",
    "IGST",
    "CGST + SGST",
    "SEZ",
    "Linked Stores",
    "Active GSTINs",
    "Last Updated",
    "Created By",
  ];

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.code,
        row.isoCode,
        row.name,
        row.igstEnabled,
        row.cgstSgstEnabled,
        row.hasSEZ,
        row.linkedStores,
        row.activeGstins,
        row.updatedAt instanceof Date
          ? row.updatedAt.toISOString()
          : String(row.updatedAt),
        row.createdBy,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];

  return lines.join("\n");
}
