import { z } from "zod";
import { calendarDate } from "./fields.js";

// A first accounting year may be longer than 12 months, but not by much
const MAX_MONTHS = 18;

const monthsBetween = (from: string, to: string): number => {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth) + 1;
};

export const accountingYearSchema = z
  .object({ fromDate: calendarDate("Start date"), toDate: calendarDate("End date") })
  .refine(({ fromDate, toDate }) => fromDate < toDate, {
    message: "End date must be after the start date",
    path: ["toDate"],
  })
  .refine(({ fromDate, toDate }) => monthsBetween(fromDate, toDate) <= MAX_MONTHS, {
    message: `An accounting year cannot cover more than ${MAX_MONTHS} months`,
    path: ["toDate"],
  });

export type AccountingYearInput = z.output<typeof accountingYearSchema>;
