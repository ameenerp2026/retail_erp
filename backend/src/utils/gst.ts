import type { Prisma } from "@prisma/client";

/** 2-digit state code + PAN + entity number + Z + check character */
export const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Used instead of a GSTIN when the other party is not registered */
export const UNREGISTERED_PARTY = "URP";

/** Business dates follow India time, whatever time zone the server runs in. */
export const todayInIndia = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

/** Indian financial year (1 April to 31 March) of a YYYY-MM-DD date, e.g. "2026-27" */
export const financialYearOf = (date: string): string => {
  const [year, month] = date.split("-").map(Number);
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
};

/**
 * Splits the GST rate: CGST + SGST within a state, IGST between states.
 * An unregistered buyer is treated as being in the seller's state.
 */
export const splitGstRate = (
  gstRate: number,
  sellerGstin: string,
  buyerGstin: string,
) => {
  const sameState =
    buyerGstin === UNREGISTERED_PARTY ||
    sellerGstin.slice(0, 2) === buyerGstin.slice(0, 2);
  return sameState
    ? { cgstRate: gstRate / 2, sgstRate: gstRate / 2, igstRate: 0 }
    : { cgstRate: 0, sgstRate: 0, igstRate: gstRate };
};

/** Next number for a seller, document type and financial year. */
export const nextDocumentNumber = async (
  tx: Prisma.TransactionClient,
  sellerGstinId: number,
  docType: "einvoice" | "ewaybill",
  financialYear: string,
): Promise<string> => {
  const sequence = await tx.documentSequence.upsert({
    where: {
      sellerGstinId_docType_financialYear: { sellerGstinId, docType, financialYear },
    },
    create: { sellerGstinId, docType, financialYear, lastNumber: 1 },
    update: { lastNumber: { increment: 1 } },
  });
  const prefix = docType === "einvoice" ? "INV" : "EWB";
  return `${prefix}/${financialYear}/${String(sequence.lastNumber).padStart(5, "0")}`;
};
