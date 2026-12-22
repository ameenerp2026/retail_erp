export const isProduction = process.env.NODE_ENV === "production";

const readInteger = (name: string, fallback: number): number => {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a non-negative whole number`);
  }
  return value;
};

export const getPort = (): number => readInteger("PORT", 5000);

/** Number of reverse proxies in front of the server (0 = directly exposed). */
export const getTrustedProxyHops = (): number => readInteger("TRUST_PROXY", 0);

/** Exact browser origins allowed to call the API, comma separated. */
export const getCorsOrigins = (): string[] =>
  (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
