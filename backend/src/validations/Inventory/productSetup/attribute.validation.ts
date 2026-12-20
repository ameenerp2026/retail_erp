import { z } from "zod";

const ATTRIBUTE_NAME_MAX = 30;
const ATTRIBUTE_VALUE_MAX = 50;

const fieldName = z
  .string({ message: "Attribute name is required" })
  .trim()
  .min(1, { message: "Attribute name is required" })
  .max(ATTRIBUTE_NAME_MAX, {
    message: `Attribute name must be at most ${ATTRIBUTE_NAME_MAX} characters`,
  });

const valueFieldName = z
  .string({ message: "Attribute value is required" })
  .trim()
  .min(1, { message: "Attribute value is required" })
  .max(ATTRIBUTE_VALUE_MAX, {
    message: `Attribute value must be at most ${ATTRIBUTE_VALUE_MAX} characters`,
  });

export const createDefinitionSchema = z.object({
  name: fieldName,
});

export const valueSchema = z.object({
  value: valueFieldName,
});

export const idParamSchema =z.object({
    id: z.coerce.number().int().positive()
})

export const renameItem  = z.object({
    id: z.coerce.number().int().positive(),
    name: fieldName
})

export const renameDefinitionsSchema = z.object({
    items:z.array(renameItem).min(1,{message:"At least one item is required"})
})
.refine(
    (body)=>{
        const names= body.items.map((item)=>item.name.toLowerCase());
        return new Set(names).size === names.length;
    },
     { message: "Attribute names must be unique", path: ["items"] },
)

export type CreateDefinitionInput = z.infer<typeof createDefinitionSchema>;
export type ValueInput = z.infer<typeof valueSchema>;
export type RenameDefinitionsInput = z.infer<typeof renameDefinitionsSchema>;