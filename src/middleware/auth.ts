
import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "./app-error.js";

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const authorization = req.headers.authorization;

  if (!authorization) {
    next(new AppError("Authentication required", 401));
    return;
  }

  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : authorization.trim();

  if (!token) {
    next(new AppError("Invalid or expired token", 401));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof decoded !== "object" ||
      typeof decoded.id !== "number" ||
      !Number.isInteger(decoded.id) ||
      decoded.id <= 0 ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      next(new AppError("Invalid or expired token", 401));
      return;
    }

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};
