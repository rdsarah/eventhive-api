
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../../middleware/app-error.js";
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent
} from "./events.service.js";
import {
  createEventSchema,
  updateEventSchema
} from "./events.validation.js";

const parseEventId = (value: unknown): number => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError("Invalid event ID", 400);
  }

  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError("Invalid event ID", 400);
  }

  return id;
};

export const createEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validation = createEventSchema.safeParse(req.body);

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

    const event = await createEvent(validation.data, req.user.id);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};

export const getEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const search = req.query.search;

    if (search !== undefined && typeof search !== "string") {
      throw new AppError("Invalid search parameter", 400);
    }

    const events = await getEvents(search);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events
    });
  } catch (error) {
    next(error);
  }
};

export const getEventByIdController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id!);
    const event = await getEventById(id);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};

export const updateEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id!);
    const validation = updateEventSchema.safeParse(req.body);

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

    const event = await updateEvent(
      id,
      req.user.id,
      validation.data
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEventController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id!);

    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    await deleteEvent(id, req.user.id);

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
