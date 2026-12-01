
import { AppError } from "../../middleware/app-error.js";
import {
  createBookingTransaction,
  getUserBookings,
  cancelBookingTransaction
} from "./bookings.repository.js";
import type { CreateBookingInput } from "./bookings.validation.js";

export const createBooking = async (
  input: CreateBookingInput,
  attendeeId: number
) => {
  const result = await createBookingTransaction(input, attendeeId);

  if (result.status === "not_found") {
    throw new AppError("Event not found", 404);
  }

  if (result.status === "own_event") {
    throw new AppError("You cannot book your own event", 403);
  }

  if (result.status === "event_started") {
    throw new AppError("Cannot book an event that has already started", 400);
  }

  if (result.status === "insufficient_seats") {
    throw new AppError("Not enough available seats", 400);
  }

  return result.booking;
};

export const getBookings = async (attendeeId: number) => {
  return getUserBookings(attendeeId);
};

export const cancelBooking = async (
  bookingId: number,
  attendeeId: number
) => {
  const result = await cancelBookingTransaction(bookingId, attendeeId);

  if (result.status === "not_found") {
    throw new AppError("Booking not found", 404);
  }

  if (result.status === "not_owner") {
    throw new AppError("You are not authorized to cancel this booking", 403);
  }

  if (result.status === "already_cancelled") {
    throw new AppError("Booking has already been cancelled", 409);
  }

  if (result.status === "event_started") {
    throw new AppError("Cannot cancel a booking after the event has started", 400);
  }

  return result.booking;
};
