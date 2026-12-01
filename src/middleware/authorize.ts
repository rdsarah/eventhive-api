
import type { Request, Response, NextFunction } from "express";
import { AppError } from "./app-error.js";

export const authorize = (
  ...allowedRoles: ("attendee" | "organizer")[]
) => {
  return (
    req: Request,
    _res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      next(new AppError("Authentication required", 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError("Access forbidden", 403));
      return;
    }

    next();
  };
};
