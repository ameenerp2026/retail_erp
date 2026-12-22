import { z } from "zod";
import { UNREGISTERED_PARTY, todayInIndia } from "../../utils/gst.js";
import {
  calendarDate,
  gstin,
  optionalText,
  positiveAmount,
  requiredId,
  requiredText,
} from "./fields.js";

const pin = (label: string) =>
  optionalText(label, 10).refine((value) => value === null || /^[1-9]\d{5}$/.test(value), {
    message: `${label} must be a 6-digit PIN code`,
  });

const document = {
  transactionType: z.enum(["outward", "inward"], {
    message: 'Transaction Type must be "Outward" or "Inward"',
  }),
  supplyType: z.enum(["b2b", "b2c", "d2c"], {
    message: "Supply Type must be one of the listed options",
  }),
  documentDate: calendarDate("Document Date").refine((date) => date <= todayInIndia(), {
    message: "Document Date cannot be a future date",
  }),
  sellerGstProfileId: requiredId("From GSTIN"),
  fromPin: pin("From PIN"),
  fromCity: optionalText("From City", 100),
  // Consumers have no GSTIN, so "URP" (unregistered person) is accepted
  toGstin: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
    z.union([z.literal(UNREGISTERED_PARTY), gstin("To GSTIN")], {
      message: "To GSTIN is not a valid GSTIN",
    }),
  ),
  toLegalName: optionalText("To Legal Name", 200),
  toPin: pin("To PIN"),
  toCity: optionalText("To City", 100),
};

const registeredBuyerForB2b = (input: { supplyType: string; toGstin: string }) =>
  input.supplyType !== "b2b" || input.toGstin !== UNREGISTERED_PARTY;
const B2B_MESSAGE = {
  message: "A Business to Business document needs the buyer's GSTIN",
  path: ["toGstin"],
};

// Tax rates are not accepted here: the server takes them from the HSN code
const invoiceItem = z
  .object({
    hsnCode: requiredText("Item HSN Code", 8),
    description: optionalText("Description", 300),
    quantity: positiveAmount("Quantity").optional().default(1),
    unit: optionalText("Unit", 10),
    rate: positiveAmount("Rate").optional(),
    taxableValue: positiveAmount("Taxable Value"),
  })
  .refine(
    ({ quantity, rate, taxableValue }) =>
      rate === undefined || taxableValue <= quantity * rate + 0.01,
    { message: "Taxable Value cannot be more than quantity × rate", path: ["taxableValue"] },
  );

export const eInvoiceSchema = z
  .object({
    ...document,
    items: z
      .array(invoiceItem, { message: "At least one line item is required" })
      .min(1, { message: "At least one line item is required" })
      .max(1000, { message: "An invoice can have at most 1000 line items" }),
  })
  .refine(registeredBuyerForB2b, B2B_MESSAGE);

export const eWayBillSchema = z
  .object({
    ...document,
    hsnCode: requiredText("Item HSN Code", 8),
    taxableValue: positiveAmount("Taxable Value"),
    vehicleNumber: requiredText("Vehicle Number", 15).transform((value) => value.toUpperCase()),
    transportMode: z.enum(["road", "rail", "air", "ship"], {
      message: "Mode of Transport must be one of the listed options",
    }),
    distanceKm: z
      .int({ message: "Distance (km) must be a positive whole number" })
      .positive({ message: "Distance (km) must be a positive whole number" })
      .max(4000, { message: "Distance (km) cannot be more than 4000" }),
  })
  .refine(registeredBuyerForB2b, B2B_MESSAGE);

export type EInvoiceInput = z.output<typeof eInvoiceSchema>;
export type EWayBillInput = z.output<typeof eWayBillSchema>;
