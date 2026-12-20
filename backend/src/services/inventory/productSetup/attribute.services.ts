import prisma from "../../../config/prisma.js";
import { httpError } from "../../../utils/httpError.js";
import type {
  CreateDefinitionInput,
  RenameDefinitionsInput,
  ValueInput,
} from "../../../validations/Inventory/productSetup/attribute.validation.js";

export type AttributeValueOutput = {
  id: number;
  value: string;
};

export type AttributeDefinitionOutput = {
  id: number;
  name: string;
  slot: number;
  values?: AttributeValueOutput[];
};

export type CreatedAttributeValueOutput = AttributeValueOutput &{attributeDefinitionId:number}
export const ProductAttributeService = {
  async list(): Promise<AttributeDefinitionOutput[]> {
    return prisma.attributeDefinition.findMany({
      orderBy: { slot: "asc" },
      select: {
        id: true,
        slot: true,
        name: true,
        values: {
          orderBy: { value: "asc" },
          select: { id: true, value: true },
        },
      },
    });
  },

  async createDefinition(
    data: CreateDefinitionInput,
    creatorId: number,
  ): Promise<AttributeDefinitionOutput> {
    const existing = await prisma.attributeDefinition.findFirst({
      where: { name: data.name },
      select: { id: true },
    });
    if (existing) {
      throw httpError(409, "Attribute definition already exists");
    }
    const { _max } = await prisma.attributeDefinition.aggregate({
      _max: { slot: true },
    });
    const slot = (_max.slot ?? 0) + 1;
    const createDefination = await prisma.attributeDefinition.create({
      data: {
        name: data.name,
        slot: slot,
        createdById: creatorId,
      },
      select: {
        id: true,
        name: true,
        slot: true,
      },
    });

    return createDefination;
  },

 
  async editDefinition(
    input: RenameDefinitionsInput,
    updatedBy: number,
  ): Promise<AttributeDefinitionOutput[]> {
    const ids = input.items.map((item) => item.id);

    const found = await prisma.attributeDefinition.count({
      where: { id: { in: ids } },
    });
    if (found !== ids.length) {
      throw httpError(404, "One or more attributes were not found");
    }
    const names = input.items.map((item) => item.name.toLowerCase());
    const clash = await prisma.attributeDefinition.findFirst({
      where: { id: { notIn: ids }, name: { in: names, mode: "insensitive" } },
      select: { name: true },
    });
    if (clash) {
      throw httpError(409, `Attribute name "${clash.name}" already exists`);
    }
    await prisma.$transaction(async (tx) => {
      for (const item of input.items) {
        await tx.attributeDefinition.update({
          where: { id: item.id },
          data: { name: `__tmp_${item.id}` },
        });
      }
      for (const item of input.items) {
        await tx.attributeDefinition.update({
          where: { id: item.id },
          data: { name: item.name, updatedById: updatedBy },
        });
      }
    });

    // 4. Return the fresh list
    return ProductAttributeService.list();
  },

   async createValue(
    data: ValueInput,
    definitionId: number,
    creatorId: number,
  ): Promise<CreatedAttributeValueOutput> {
    const definition = await prisma.attributeDefinition.findUnique({
      where: { id: definitionId },
      select: { name: true },
    });
    if (!definition) {
      throw httpError(404, "Attribute definition not found");
    }

    const duplicate = await prisma.attributeValue.findFirst({
      where: {
        attributeDefinitionId: definitionId,
        value: { equals: data.value, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw httpError(
        409,
        `"${data.value}" already exists in ${definition.name}`,
      );
    }

    return prisma.attributeValue.create({
      data: {
        attributeDefinitionId: definitionId,
        value: data.value,
        createdById: creatorId,
      },
      select: { id: true, value: true,attributeDefinitionId:true },
    });
  },
};
