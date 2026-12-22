import { z } from "zod";
import { GSTIN_PATTERN } from "../../utils/gst.js";

const MAX_AMOUNT = 9_999_999_999_999.99;
const blankTo =
  <T>(replacement: T) =>
  (value: unknown) =>
    value === "" || value === null || value === undefined ? replacement : value;

export const requiredText = (label: string, max: number) =>
  z
    .string({ message: `${label} is required` })
    .trim()
    .min(1, { message: `${label} is required` })
    .max(max, { message: `${label} must be at most ${max} characters` });

export const optionalText = (label: string, max: number) =>
  z
    .string({ message: `${label} must be text` })
    .trim()
    .max(max, { message: `${label} must be at most ${max} characters` })
    .nullish()
    .transform((value) => value || null);

/** Optional on the form, for columns that do not allow NULL */
export const textOrEmpty = (label: string, max: number) =>
  optionalText(label, max).transform((value) => value ?? "");

export const requiredId = (label: string) =>
  z.coerce
    .number({ message: `${label} is required` })
    .int({ message: `${label} is invalid` })
    .positive({ message: `${label} is required` });

/** Empty, 0 and missing all mean "none" */
export const optionalId = (label: string) =>
  z
    .preprocess(
      (value) => (value === 0 || value === "0" ? null : blankTo(null)(value)),
      z.coerce
        .number({ message: `${label} is invalid` })
        .int({ message: `${label} is invalid` })
        .positive({ message: `${label} is invalid` })
        .nullable(),
    )
    .optional();

/** The debit/credit type carries the sign, so amounts are never negative */
export const optionalAmount = (label: string) =>
  z
    .preprocess(
      blankTo(undefined),
      z.coerce
        .number({ message: `${label} must be a number` })
        .min(0, { message: `${label} cannot be negative` })
        .max(MAX_AMOUNT, { message: `${label} is too large` })
        .optional(),
    )
    .optional();

export const positiveAmount = (label: string) =>
  z.coerce
    .number({ message: `${label} must be a positive number` })
    .positive({ message: `${label} must be a positive number` })
    .max(MAX_AMOUNT, { message: `${label} is too large` });

export const calendarDate = (label: string) =>
  z.iso.date({ message: `${label} must be a valid date (YYYY-MM-DD)` });

export const gstin = (label: string) =>
  z
    .string({ message: `${label} is required` })
    .trim()
    .toUpperCase()
    .min(1, { message: `${label} is required` })
    .regex(GSTIN_PATTERN, { message: `${label} is not a valid GSTIN` });

export const statusField = z
  .enum(["active", "inactive"], { message: "Status must be active or inactive" })
  .optional();
