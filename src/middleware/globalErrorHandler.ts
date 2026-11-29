import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../utils/AppError";

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "Route not found"));
};

export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors && { errors: err.errors }),
    });
    return;
  }

  
  if (typeof err?.type === "string" && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ success: false, message: "Invelid request body" });
    return;
  }

  console.error(err);
  res.status(500).json({ success: false, message: "Intarnal Server Error" });
};