import type { PrismaClient } from "@prisma/client";
import { sampleAttributes } from "../../data/Inventory/productSetup/attributes.data.js";

export async function seedAttributes(prisma: PrismaClient) {
  if (process.env.NODE_ENV === "production") {
    console.log("Skipping attributes seed in production");
    return;
  }

  const admin = await prisma.user.findFirst({
    where: { email: "admin@streamys.in" },
    select: { id: true },
  });
  if (!admin) throw new Error("Admin user not found: run the adminUser seed first");

  let definitionsCreated = 0;
  let valuesCreated = 0;

  await prisma.$transaction(async (tx) => {
    for (const attr of sampleAttributes) {
      // 1. Reuse the attribute if it exists (an admin may already have made it)
      let definition = await tx.attributeDefinition.findFirst({
        where: { name: { equals: attr.name, mode: "insensitive" } },
        select: { id: true },
      });

      // 2. Otherwise create it; if its slot is taken, use the next free slot
      if (!definition) {
        const slotTaken = await tx.attributeDefinition.findUnique({
          where: { slot: attr.slot },
          select: { id: true },
        });
        let slot = attr.slot;
        if (slotTaken) {
          const { _max } = await tx.attributeDefinition.aggregate({ _max: { slot: true } });
          slot = (_max.slot ?? 0) + 1;
        }
        definition = await tx.attributeDefinition.create({
          data: { slot, name: attr.name, createdById: admin.id },
          select: { id: true },
        });
        definitionsCreated++;
      }

      // 3. Add values; existing ones are skipped by the unique rule
      const result = await tx.attributeValue.createMany({
        data: attr.values.map((value) => ({
          attributeDefinitionId: definition!.id,
          value,
          createdById: admin.id,
        })),
        skipDuplicates: true,
      });
      valuesCreated += result.count;
    }
  });

  console.log(`Attributes: ${definitionsCreated} definitions created, ${valuesCreated} values inserted`);
}