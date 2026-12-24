// utils/dateFormat.ts
//
// Centralised date formatting helpers. All date rendering should go through
// these so the display format stays consistent and is changed in one place.
//
// The helpers are intentionally defensive: the API returns ISO strings
// (e.g. "2026-04-01T00:00:00.000Z") while some legacy/mock data is already
// pre-formatted (e.g. "01 Apr 2026"). Anything that cannot be parsed is
// returned untouched rather than rendering "Invalid Date".

export type DateInput = string | number | Date | null | undefined;

/** Shown when a date is missing or empty. */
export const DATE_PLACEHOLDER = "—";

const LOCALE = "en-GB";

const DATE_OPTS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "short",
  year: "numeric",
};

const DATE_LONG_OPTS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "long",
  year: "numeric",
};

const TIME_OPTS: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
};

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** Normalize en-GB "Sept" to consistent 3-letter "Sep". */
function normalizeShortMonth(formatted: string): string {
  return formatted.replace(/\bSept\b/g, "Sep");
}

/** Parse any supported input into a valid Date, or null when not parseable. */
function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Normalize legacy IST-midnight UTC timestamps (18:30Z) to intended UTC calendar date. */
function toUtcCalendarDate(value: DateInput): Date | null {
  const date = toDate(value);
  if (!date) return null;
  const copy = new Date(date.getTime());
  if (copy.getUTCHours() === 18 && copy.getUTCMinutes() === 30) {
    copy.setUTCMinutes(copy.getUTCMinutes() + 330);
  }
  return copy;
}

/**
 * Fallback for values that aren't parseable as a date. Pre-formatted strings
 * pass straight through so existing display values keep working.
 */
function fallback(value: DateInput, placeholder: string): string {
  if (typeof value === "string" && value.trim() !== "") {
    return normalizeShortMonth(value);
  }
  return placeholder;
}

/** "01 Apr 2026" — the default format used in tables and detail panels. */
export const formatDate = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  return normalizeShortMonth(date.toLocaleDateString(LOCALE, DATE_OPTS));
};

/** "01 Sep 2025" — UTC calendar date with consistent 3-letter month. */
export const formatDateUTC = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toUtcCalendarDate(value);
  if (!date) return fallback(value, placeholder);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const mon = MONTH_ABBR[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} ${mon} ${year}`;
};

/** "01 April 2026" — long month variant (used by GSTIN "Last Verified"). */
export const formatDateLong = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  return date.toLocaleDateString(LOCALE, DATE_LONG_OPTS);
};

/** "01 Apr 2026, 9:14 am" — date plus time, for "last modified" columns. */
export const formatDateTime = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  return normalizeShortMonth(
    date.toLocaleString(LOCALE, { ...DATE_OPTS, ...TIME_OPTS }),
  );
};

/** "01 Apr 2026 18:32" — local 24-hour date-time with consistent 3-letter month. */
export const formatDateTime24 = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  const day = String(date.getDate()).padStart(2, "0");
  const mon = MONTH_ABBR[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const mins = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${mon} ${year} ${hours}:${mins}`;
};

/** "01 Apr 2026 18:32" — UTC 24-hour date-time with consistent 3-letter month. */
export const formatDateTimeUTC24 = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const mon = MONTH_ABBR[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const mins = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${mon} ${year} ${hours}:${mins}`;
};

/** "9:14 am" — time only. */
export const formatTime = (
  value: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => {
  const date = toDate(value);
  if (!date) return fallback(value, placeholder);
  return date.toLocaleTimeString(LOCALE, TIME_OPTS);
};

/** "01 Apr 2026 — 31 Mar 2027" — inclusive range, used for accounting years. */
export const formatDateRange = (
  from: DateInput,
  to: DateInput,
  placeholder = DATE_PLACEHOLDER,
): string => `${formatDate(from, placeholder)} — ${formatDate(to, placeholder)}`;

/** "2026-04-01" — the value shape required by `<input type="date">`. */
export const formatDateForInput = (value: DateInput): string => {
  const date = toDate(value);
  if (!date) return "";

  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** "FY 2026-27" — financial year label derived from a start/end date pair. */
export const formatFinancialYearName = (
  from: DateInput,
  to: DateInput,
): string => {
  const fromDate = toDate(from);
  const toDate_ = toDate(to);
  if (!fromDate || !toDate_) return "";

  const startYear = fromDate.getFullYear();
  const endYear = `${toDate_.getFullYear()}`.slice(-2);
  return `FY ${startYear}-${endYear}`;
};

/** Derive Indian financial year label ("FY 2025-26") from a date in UTC. */
export const deriveFinancialYearUTC = (value: DateInput): string => {
  const date = toUtcCalendarDate(value);
  if (!date) return "";
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth(); // 3 = April
  const startYear = month >= 3 ? year : year - 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
};

/** Parse period label like "SEP-25", "Sep 2025", or "Sept 2031" into a sortable timestamp. */
export const parsePeriodTimestamp = (
  period: string | undefined | null,
  fallbackDate?: DateInput,
): number => {
  if (period) {
    const clean = period.trim().toUpperCase().replace(/\s+/g, "-");
    const match = clean.match(/^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEPT|SEP|OCT|NOV|DEC)-(\d{2}|\d{4})$/);
    if (match) {
      const monthKey = match[1] === "SEPT" ? "SEP" : match[1];
      const monthIdx = MONTH_ABBR.findIndex((m) => m.toUpperCase() === monthKey);
      const rawYear = Number(match[2]);
      const fullYear = match[2].length === 2 ? 2000 + rawYear : rawYear;
      if (monthIdx >= 0 && Number.isFinite(fullYear)) {
        return Date.UTC(fullYear, monthIdx, 1);
      }
    }
  }
  const parsed = toUtcCalendarDate(fallbackDate);
  return parsed ? parsed.getTime() : 0;
};

/** Extract just the year, e.g. for deriving period labels. */
export const getYear = (value: DateInput): number | null => {
  const date = toDate(value);
  return date ? date.getFullYear() : null;
};
