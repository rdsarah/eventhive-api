
import type { Request, Response } from "express";
import { AppError } from "../../middleware/app-error.js";
import {
  createBookingSchema
} from "./bookings.validation.js";
import {
  createBooking,
  getBookings,
  cancelBooking
} from "./bookings.service.js";

const parseBookingId = (value: unknown): number => {
  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value)
  ) {
    throw new AppError("Invalid booking ID", 400);
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id)) {
    throw new AppError("Invalid booking ID", 400);
  }

  return id;
};

export const createBookingController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const validation = createBookingSchema.safeParse(req.body);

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

  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }

  const booking = await createBooking(
    validation.data,
    req.user.id
  );

  res.status(201).json({
    success: true,
    message: "Booking created successfully",
    data: booking
  });
};

export const getBookingsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }

  const bookings = await getBookings(req.user.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings
  });
};

export const cancelBookingController = async (
  req: Request,
  res: Response
): Promise<void> => {
  const bookingId = parseBookingId(req.params.id);

  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }

  const booking = await cancelBooking(
    bookingId,
    req.user.id
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking
  });
};
