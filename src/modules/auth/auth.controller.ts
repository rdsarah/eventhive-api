
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/app-error.js";
import { login, signup } from "./auth.service.js";
import {
  loginSchema,
  signupSchema
} from "./auth.validation.js";

export const signupController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = signupSchema.safeParse(req.body);

    if (!validation.success) {
      throw new AppError(
        "Validation failed",
        400,
        validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      );
    }

    const user = await signup(validation.data);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = loginSchema.safeParse(req.body);

    if (!validation.success) {
      throw new AppError(
        "Validation failed",
        400,
        validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      );
    }

    const result = await login(validation.data);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
