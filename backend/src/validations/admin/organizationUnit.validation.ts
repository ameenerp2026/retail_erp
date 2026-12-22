import { z } from "zod";
import { gstin, requiredId, requiredText, textOrEmpty } from "./fields.js";

export const organizationUnitSchema = z.object({
  name: requiredText("Unit name", 200),
  type: z.enum(["Head Office", "Regional Office", "Branch", "Warehouse"], {
    message: "Unit type is required",
  }),
  group: requiredId("Organization Group"),
  gstin: gstin("GSTIN"),
  manager: textOrEmpty("Manager", 200),
  state: textOrEmpty("State", 100),
  address: textOrEmpty("Address", 500),
});

export type OrganizationUnitInput = z.output<typeof organizationUnitSchema>;
