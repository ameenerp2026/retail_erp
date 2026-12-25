import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { sendError } from "../utils/apiError.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge ? "The uploaded file is too large" : "Invalid file upload",
    });
    return;
  }
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Request body is not valid JSON" });
    return;
  }
  if (error?.type === "entity.too.large") {
    res.status(413).json({ success: false, message: "The uploaded data is too large" });
    return;
  }
  sendError(res, error);
};
