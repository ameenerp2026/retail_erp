import { z } from "zod";
import { requiredText, textOrEmpty } from "./fields.js";

const matching = (label: string, max: number, pattern: RegExp, message: string) =>
  textOrEmpty(label, max).refine((value) => value === "" || pattern.test(value), { message });

export const organizationGroupSchema = z.object({
  shortName: textOrEmpty("Short Name", 50),
  financialYear: requiredText("Financial Year", 50),
  currency: textOrEmpty("Base Currency", 10),
  companyName: requiredText("Company Name", 200),
  cinNumber: matching(
    "CIN Number",
    21,
    /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/,
    "CIN Number is not valid",
  ),
  panNumber: requiredText("PAN Number", 10).regex(/^[A-Z]{5}\d{4}[A-Z]$/, {
    message: "PAN Number is not valid",
  }),
  email: matching("Email Address", 200, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email Address is not valid"),
  phoneNumber: matching("Phone Number", 20, /^\+?[\d\s()-]{7,20}$/, "Phone Number is not valid"),
  website: matching("Website", 300, /^https?:\/\/\S+$/i, "Website must start with http:// or https://"),
  address: requiredText("Registered Address", 500),
  state: textOrEmpty("State", 100),
  country: textOrEmpty("Country", 100),
  pinCode: matching("Pin Code", 10, /^[1-9]\d{5}$/, "Pin Code must have 6 digits"),
});

export type OrganizationGroupInput = z.output<typeof organizationGroupSchema>;
