
import type { ErrorRequestHandler } from "express";
import { AppError } from "./app-error.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {})
    });
    return;
  }

  console.error("Unexpected application error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};
