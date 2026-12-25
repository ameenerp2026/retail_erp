import { z } from "zod";
import { optionalText, requiredText } from "../../admin/fields.js";

export const PAN_PATTERN = /^[A-Z]{5}\d{4}[A-Z]$/;

export const organisationSchema = z.object({
  legalName: requiredText("Legal name", 150),
  tradeName: optionalText("Trade name", 150),
  pan: requiredText("PAN", 10)
    .toUpperCase()
    .regex(PAN_PATTERN, { message: "PAN must be 10 characters, like AAAAA9999A" }),
  contactEmail: requiredText("Contact email", 200).pipe(
    z.email({ message: "Contact email is not valid" }),
  ),
  contactPhone: requiredText("Contact phone", 20)
    .transform((value) => value.replace(/[\s-]/g, "").replace(/^\+91/, ""))
    .refine((value) => /^[6-9]\d{9}$/.test(value), {
      message: "Contact phone must be a 10-digit mobile number",
    }),
  financialYearStartMonth: z
    .number({ message: "Financial year start is required" })
    .int({ message: "Financial year start is not valid" })
    .min(1, { message: "Financial year start is not valid" })
    .max(12, { message: "Financial year start is not valid" }),
  addressLine1: requiredText("Address line 1", 200),
  addressLine2: optionalText("Address line 2", 200),
  city: requiredText("City", 100),
  state: requiredText("State", 2).regex(/^[A-Z]{2}$/, { message: "State is not valid" }),
  pinCode: requiredText("PIN code", 6).regex(/^[1-9]\d{5}$/, {
    message: "PIN code must have 6 digits",
  }),
});

export type OrganisationInput = z.output<typeof organisationSchema>;
