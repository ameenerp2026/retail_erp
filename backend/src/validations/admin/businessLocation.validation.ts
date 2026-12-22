import {
  BusinessCategory,
  LocationType,
  RegistrationType,
} from "@prisma/client";
import { z } from "zod";
import { optionalText, requiredId, requiredText } from "./fields.js";

const optionalMatch = (label: string, pattern: RegExp) =>
  optionalText(label, 200).refine((value) => value === null || pattern.test(value), {
    message: `${label} is not valid`,
  });

const flag = z.boolean({ message: "Must be true or false" }).default(false);

export const businessLocationSchema = z.object({
  locationName: requiredText("Location name", 200),
  parentOrganizationUnitId: requiredId("Organization unit"),
  locationType: z.enum(LocationType, { message: "Select a location type" }),
  businessCategory: z.enum(BusinessCategory, { message: "Select a business category" }),

  addressLine1: requiredText("Address line 1", 300),
  addressLine2: optionalText("Address line 2", 300),
  landmark: optionalText("Landmark", 200),
  city: requiredText("City", 100),
  state: requiredText("State", 100),
  country: requiredText("Country", 100),
  pinCode: requiredText("PIN code", 6).regex(/^[1-9]\d{5}$/, {
    message: "PIN code must be 6 digits",
  }),

  contactPerson: requiredText("Contact person", 200),
  phoneNumber: optionalMatch("Phone number", /^\+?[0-9\s()-]{7,20}$/),
  email: optionalMatch("Email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  emergencyContact: optionalMatch("Emergency contact", /^\d{10}$/),

  linkedGSTINId: requiredId("Linked GSTIN"),
  registrationType: z.enum(RegistrationType, { message: "Select a registration type" }),

  defaultBillingLocation: flag,
  defaultStockLocation: flag,
  allowSales: flag,
  allowPurchase: flag,
  allowInventory: flag,
  allowDispatch: flag,
  allowPOS: flag,
});

export type BusinessLocationInput = z.output<typeof businessLocationSchema>;
