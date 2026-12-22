import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
const common = {
  windowMs: WINDOW_MS,
  // Only failed logins count
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  message: { message: "Too many failed login attempts. Try again in 15 minutes." },
};
const clientIp = (req: Request) => ipKeyGenerator(req.ip ?? "unknown");

/** Slows down guessing one account's password. */
export const loginAccountLimiter = rateLimit({
  ...common,
  limit: 10,
  keyGenerator: (req) =>
    `${clientIp(req)}:${String(req.body?.email ?? "").trim().toLowerCase()}`,
});

/** Slows down trying many accounts from one address. */
export const loginIpLimiter = rateLimit({
  ...common,
  limit: 50,
  keyGenerator: clientIp,
});
