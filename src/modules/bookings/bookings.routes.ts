
import { Router } from "express";
import {
  createBookingController,
  getBookingsController,
  cancelBookingController
} from "./bookings.controller.js";
import { authenticate } from "../../middleware/auth.js";

const bookingsRouter = Router();

bookingsRouter.post("/", authenticate, createBookingController);
bookingsRouter.get("/", authenticate, getBookingsController);
bookingsRouter.patch("/:id/cancel", authenticate, cancelBookingController);

export default bookingsRouter;
