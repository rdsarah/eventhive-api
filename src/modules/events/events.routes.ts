
import { Router } from "express";
import {
  createEventController,
  getEventsController,
  getEventByIdController,
  updateEventController,
  deleteEventController
} from "./events.controller.js";
import { authenticate } from "../../middleware/auth.js";
import { authorize } from "../../middleware/authorize.js";

const eventsRouter = Router();

eventsRouter.get("/", getEventsController);
eventsRouter.get("/:id", getEventByIdController);

eventsRouter.post(
  "/",
  authenticate,
  authorize("organizer"),
  createEventController
);

eventsRouter.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  updateEventController
);

eventsRouter.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  deleteEventController
);

export default eventsRouter;
