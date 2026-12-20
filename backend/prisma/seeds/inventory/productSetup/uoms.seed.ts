import type { PrismaClient } from "@prisma/client";

// shortName, name, GST UQC code, decimal places
const uoms: [string, string, string, number][] = [
  ["PCS", "Pieces", "PCS", 0],
  ["BOX", "Box", "BOX", 0],
  ["CTN", "Carton", "CTN", 0],
  ["KG", "Kilogram", "KGS", 3],
  ["GM", "Grams", "GMS", 0],
  ["MT", "Metric Ton", "MTS", 3],
  ["LTR", "Litre", "LTR", 3],
  ["ML", "Millilitre", "MLT", 0],
  ["MTR", "Metre", "MTR", 2],
  ["CM", "Centimetre", "CMS", 0],
  ["BTL", "Bottle", "BTL", 0],
  ["PKT", "Packet", "PAC", 0],
  ["STR", "Strip", "OTH", 0],
  ["DOZ", "Dozen", "DOZ", 0],
  ["PAIR", "Pair", "PRS", 0],
  ["SET", "Set", "SET", 0],
  ["ROLL", "Roll", "ROL", 0],
  ["BAG", "Bag", "BAG", 0],
  ["CAN", "Can", "CAN", 0],
  ["TUB", "Tube", "TUB", 0],
];

export async function seedUoms(prisma: PrismaClient) {
  if (process.env.NODE_ENV === "production") {
    console.log("Skipping UOM seed in production");
    return;
  }

  const admin = await prisma.user.findFirst({
    where: { email: "admin@streamys.in" },
    select: { id: true },
  });
  if (!admin) throw new Error("Admin user not found: run the adminUser seed first");

  // GST UQC code → id, in one query
  const uqcs = await prisma.gstUqc.findMany({ select: { id: true, code: true } });
  const uqcId = new Map(uqcs.map((u) => [u.code, u.id]));

  let created = 0;
  for (const [shortName, name, uqcCode, decimalPlaces] of uoms) {
    const gstUqcId = uqcId.get(uqcCode);
    if (!gstUqcId) throw new Error(`GST UQC "${uqcCode}" not found for UOM ${shortName}`);

    const existing = await prisma.uom.findUnique({ where: { shortName }, select: { id: true } });
    if (existing) continue;

    await prisma.uom.create({
      data: { shortName, name, gstUqcId, decimalPlaces, createdById: admin.id },
    });
    created++;
  }
  console.log(`UOMs: ${created} created, ${uoms.length - created} already existed`);
}