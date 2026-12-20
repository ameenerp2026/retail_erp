import { HierarchyLevel } from "@prisma/client";
import type { PrismaClient } from "@prisma/client";
import { sampleHierarchy, type SeedNode } from "./productHierarchy.data.js";

const ADMIN_EMAIL = "admin@streamys.in";
const LEVELS: HierarchyLevel[] = [
  HierarchyLevel.GROUP,
  HierarchyLevel.DEPARTMENT,
  HierarchyLevel.SECTION,
];

export async function seedProductHierarchy(prisma: PrismaClient) {
  // 1. Never add sample hierarchy data to production
  if (process.env.NODE_ENV === "production") {
    console.warn("⚠ Skipped sample product hierarchy in production");
    return;
  }

  const counts: Record<HierarchyLevel, number> = {
    [HierarchyLevel.GROUP]: 0,
    [HierarchyLevel.DEPARTMENT]: 0,
    [HierarchyLevel.SECTION]: 0,
  };

  // 2. Find the admin user, to save as createdById and scope the hierarchy
  await prisma.$transaction(async (tx) => {
    const admin = await tx.user.findUnique({
      where: { email: ADMIN_EMAIL },
      select: { id: true, organizationGroupId: true },
    });
    if (!admin) {
      throw new Error(`User ${ADMIN_EMAIL} not found. Create the admin user first.`);
    }
    if (!admin.organizationGroupId) {
      throw new Error(`User ${ADMIN_EMAIL} does not have an organization group assigned.`);
    }

    // 3. Upsert the nested hierarchy without changing existing rows
    const seedNode = async (
      node: SeedNode,
      parentId: number | null,
      depth: number,
    ): Promise<void> => {
      const level = LEVELS[depth];
      if (!level) {
        throw new Error(`Invalid product hierarchy depth ${depth} at code ${node.code}.`);
      }

      const savedNode = await tx.productHierarchy.upsert({
        where: {
          organizationGroupId_level_code: {
            organizationGroupId: admin.organizationGroupId,
            level,
            code: node.code,
          },
        },
        create: {
          code: node.code,
          name: node.name,
          level,
          parentId,
          organizationGroupId: admin.organizationGroupId,
          createdById: admin.id,
        },
        update: {},
      });

      counts[level] += 1;
      for (const child of node.children ?? []) {
        await seedNode(child, savedNode.id, depth + 1);
      }
    };

    for (const group of sampleHierarchy) {
      await seedNode(group, null, 0);
    }
  });

  console.log(
    `Product hierarchy: ${counts[HierarchyLevel.GROUP]} groups, ${counts[HierarchyLevel.DEPARTMENT]} departments, ${counts[HierarchyLevel.SECTION]} sections`,
  );
}
