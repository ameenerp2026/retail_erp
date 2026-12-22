import type { Response } from "express";
import type { ZodType } from "zod";
import { httpError } from "./httpError.js";

export type FieldErrors = Record<string, string[]>;
export type AppError = Error & {
  status?: number;
  code?: string;
  errors?: unknown;
};

export const toAppError = (cause: unknown): AppError =>
  cause instanceof Error ? cause : new Error(String(cause));

/** A 4xx error tied to one form field. */
export const fieldError = (
  field: string,
  message: string,
  status = 422,
  code?: string,
) => httpError(status, message, { errors: { [field]: [message] }, code });

/** Validates a request body and throws a 422 listing every invalid field. */
export const parseInput = <T>(schema: ZodType<T>, body: unknown): T => {
  const result = schema.safeParse(body ?? {});
  if (result.success) return result.data;

  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    (errors[issue.path.join(".") || "form"] ??= []).push(issue.message);
  }
  throw httpError(422, result.error.issues[0].message, { errors });
};

export const parseId = (value: unknown, label = "id"): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, `Invalid ${label}`);
  return id;
};

type KnownError = { status: number; message: string; field?: string };

const DEFAULT_ERRORS: Record<string, KnownError> = {
  P2002: { status: 409, message: "This record already exists" },
  P2003: { status: 422, message: "One of the selected references does not exist" },
  P2000: { status: 422, message: "One of the values is too long" },
  P2025: { status: 404, message: "Record not found" },
};

/**
 * Sends an error response. Only messages written for the user are sent;
 * anything unexpected is logged and reported as a generic 500.
 */
export const sendError = (
  res: Response,
  cause: unknown,
  known: Record<string, KnownError> = {},
) => {
  const error = toAppError(cause);
  if (error.status && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      error: error.message,
      ...(error.code ? { code: error.code } : {}),
      ...(error.errors ? { errors: error.errors } : {}),
    });
  }

  const match = error.code
    ? (known[error.code] ?? DEFAULT_ERRORS[error.code])
    : undefined;
  if (match) {
    return res.status(match.status).json({
      success: false,
      message: match.message,
      error: match.message,
      ...(match.field ? { errors: { [match.field]: [match.message] } } : {}),
    });
  }

  console.error(error);
  if (error.name === "PrismaClientValidationError") {
    const invalid = "Some fields are missing or invalid";
    return res.status(422).json({ success: false, message: invalid, error: invalid });
  }
  const message = "Something went wrong. Please try again.";
  return res.status(500).json({ success: false, message, error: message });
};
