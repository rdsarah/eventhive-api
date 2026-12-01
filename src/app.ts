
import express from "express";
import { errorHandler } from "./middleware/error-handler.js";
import authRouter from "./modules/auth/auth.routes.js";
import eventsRouter from "./modules/events/events.routes.js";
import bookingsRouter from "./modules/bookings/bookings.routes.js";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EventHive API is running",
    data: null
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventsRouter);
app.use("/api/v1/bookings", bookingsRouter);

app.use(errorHandler);

export default app;
