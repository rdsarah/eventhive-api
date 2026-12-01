
import { pool } from "../../config/database.js";
import type { CreateBookingInput } from "./bookings.validation.js";

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEvent extends BookingRecord {
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
}

type CreateBookingResult =
  | { status: "created"; booking: BookingRecord }
  | { status: "not_found" }
  | { status: "own_event" }
  | { status: "event_started" }
  | { status: "insufficient_seats" };

type CancelBookingResult =
  | { status: "cancelled"; booking: BookingRecord }
  | { status: "not_found" }
  | { status: "not_owner" }
  | { status: "already_cancelled" }
  | { status: "event_started" };

export const createBookingTransaction = async (
  input: CreateBookingInput,
  attendeeId: number
): Promise<CreateBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<{
      id: number;
      organizer_id: number;
      available_seats: number;
      started: boolean;
    }>(
      `SELECT
         id,
         organizer_id,
         available_seats,
         date <= LOCALTIMESTAMP AS started
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    if (event.organizer_id === attendeeId) {
      await client.query("ROLLBACK");
      return { status: "own_event" };
    }

    if (event.started) {
      await client.query("ROLLBACK");
      return { status: "event_started" };
    }

    if (event.available_seats < input.tickets_booked) {
      await client.query("ROLLBACK");
      return { status: "insufficient_seats" };
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2`,
      [input.tickets_booked, input.event_id]
    );

    const bookingResult = await client.query<BookingRecord>(
      `INSERT INTO bookings (
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status
       )
       SELECT $1, $3, $2, price * $2::integer, 'confirmed'
       FROM events
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked,
                 total_price, status, created_at, updated_at`,
      [input.event_id, input.tickets_booked, attendeeId]
    );

    await client.query("COMMIT");

    return {
      status: "created",
      booking: bookingResult.rows[0]!
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getUserBookings = async (
  attendeeId: number
): Promise<BookingWithEvent[]> => {
  const result = await pool.query<BookingWithEvent>(
    `SELECT
       b.id,
       b.event_id,
       b.attendee_id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       b.updated_at,
       json_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event
     FROM bookings b
     INNER JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [attendeeId]
  );

  return result.rows;
};

export const cancelBookingTransaction = async (
  bookingId: number,
  attendeeId: number
): Promise<CancelBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const initialResult = await client.query<{
      id: number;
      event_id: number;
      attendee_id: number;
    }>(
      `SELECT id, event_id, attendee_id
       FROM bookings
       WHERE id = $1`,
      [bookingId]
    );

    const initialBooking = initialResult.rows[0];

    if (!initialBooking) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    if (initialBooking.attendee_id !== attendeeId) {
      await client.query("ROLLBACK");
      return { status: "not_owner" };
    }

    const eventResult = await client.query<{ started: boolean }>(
      `SELECT date <= LOCALTIMESTAMP AS started
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [initialBooking.event_id]
    );

    const bookingResult = await client.query<BookingRecord>(
      `SELECT id, event_id, attendee_id, tickets_booked,
              total_price, status, created_at, updated_at
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId]
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    if (booking.attendee_id !== attendeeId) {
      await client.query("ROLLBACK");
      return { status: "not_owner" };
    }

    if (booking.status === "cancelled") {
      await client.query("ROLLBACK");
      return { status: "already_cancelled" };
    }

    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    if (event.started) {
      await client.query("ROLLBACK");
      return { status: "event_started" };
    }

    const updatedResult = await client.query<BookingRecord>(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked,
                 total_price, status, created_at, updated_at`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query("COMMIT");

    return {
      status: "cancelled",
      booking: updatedResult.rows[0]!
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
