
import { AppError } from "../../middleware/app-error.js";
import {
  createEvent as createEventRecord,
  getAllEvents,
  findEventById,
  findEventWithOrganizer,
  updateEventSafely,
  deleteEventSafely
} from "./events.repository.js";
import type {
  CreateEventInput,
  UpdateEventInput
} from "./events.validation.js";

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number
) => {
  return createEventRecord(input, organizerId);
};

export const getEvents = async (search?: string) => {
  return getAllEvents(search);
};

export const getEventById = async (id: number) => {
  const event = await findEventWithOrganizer(id);

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  return event;
};

export const updateEvent = async (
  id: number,
  organizerId: number,
  input: UpdateEventInput
) => {
  // Check existence before checking ownership.
  const existingEvent = await findEventById(id);

  if (!existingEvent) {
    throw new AppError("Event not found", 404);
  }

  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to update this event", 403);
  }

  const result = await updateEventSafely(id, input);

  if (result.status === "not_found") {
    throw new AppError("Event not found", 404);
  }

  if (result.status === "insufficient_seats") {
    throw new AppError(
      "Total seats cannot be less than the number of confirmed tickets",
      400
    );
  }

  return result.event;
};

export const deleteEvent = async (
  id: number,
  organizerId: number
) => {
  // Check existence before checking ownership.
  const existingEvent = await findEventById(id);

  if (!existingEvent) {
    throw new AppError("Event not found", 404);
  }

  if (existingEvent.organizer_id !== organizerId) {
    throw new AppError("You are not authorized to delete this event", 403);
  }

  const result = await deleteEventSafely(id);

  if (result.status === "not_found") {
    throw new AppError("Event not found", 404);
  }

  if (result.status === "has_confirmed_bookings") {
    throw new AppError(
      "Cannot delete an event with confirmed bookings",
      400
    );
  }
};
