
import { pool } from "../../config/database.js";
import type {
  CreateEventInput,
  UpdateEventInput
} from "./events.validation.js";

export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export const createEvent = async (
  input: CreateEventInput,
  organizerId: number
): Promise<EventRecord> => {
  const result = await pool.query<EventRecord>(
    `INSERT INTO events (
       title,
       description,
       category,
       date,
       location,
       total_seats,
       available_seats,
       price,
       organizer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId
    ]
  );

  return result.rows[0]!;
};

export const getAllEvents = async (
  search?: string
): Promise<EventRecord[]> => {
  if (search) {
    const result = await pool.query<EventRecord>(
      `SELECT *
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );

    return result.rows;
  }

  const result = await pool.query<EventRecord>(
    `SELECT *
     FROM events
     ORDER BY created_at DESC`
  );

  return result.rows;
};

export const findEventById = async (
  id: number
): Promise<EventRecord | undefined> => {
  const result = await pool.query<EventRecord>(
    `SELECT *
     FROM events
     WHERE id = $1`,
    [id]
  );

  return result.rows[0];
};

export const findEventWithOrganizer = async (
  id: number
): Promise<EventWithOrganizer | undefined> => {
  const result = await pool.query<EventWithOrganizer>(
    `SELECT
       e.*,
       json_build_object(
         'id', u.id,
         'name', u.name,
         'email', u.email
       ) AS organizer
     FROM events e
     INNER JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  return result.rows[0];
};

export type UpdateEventResult =
  | { status: "not_found" }
  | { status: "insufficient_seats" }
  | { status: "updated"; event: EventRecord };

export const updateEventSafely = async (
  id: number,
  input: UpdateEventInput
): Promise<UpdateEventResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query<EventRecord>(
      `SELECT *
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    let availableSeats = event.available_seats;

    if (input.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0)::text AS sold
         FROM bookings
         WHERE event_id = $1
         AND status = 'confirmed'`,
        [id]
      );

      const sold = Number(soldResult.rows[0]?.sold ?? 0);

      if (input.total_seats < sold) {
        await client.query("ROLLBACK");
        return { status: "insufficient_seats" };
      }

      availableSeats = input.total_seats - sold;
    }

    const allowedFields: (keyof UpdateEventInput)[] = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price"
    ];

    const values: unknown[] = [];
    const assignments: string[] = [];

    for (const field of allowedFields) {
      const value = input[field];

      if (value !== undefined) {
        values.push(value);
        assignments.push(`${field} = $${values.length}`);
      }
    }

    if (input.total_seats !== undefined) {
      values.push(availableSeats);
      assignments.push(`available_seats = $${values.length}`);
    }

    values.push(id);

    const result = await client.query<EventRecord>(
      `UPDATE events
       SET ${assignments.join(", ")}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    await client.query("COMMIT");

    return {
      status: "updated",
      event: result.rows[0]!
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export type DeleteEventResult =
  | { status: "not_found" }
  | { status: "has_confirmed_bookings" }
  | { status: "deleted" };

export const deleteEventSafely = async (
  id: number
): Promise<DeleteEventResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );

    if (eventResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { status: "not_found" };
    }

    const bookingResult = await client.query(
      `SELECT 1
       FROM bookings
       WHERE event_id = $1
       AND status = 'confirmed'
       LIMIT 1`,
      [id]
    );

    if (bookingResult.rows.length > 0) {
      await client.query("ROLLBACK");
      return { status: "has_confirmed_bookings" };
    }

    await client.query(
      `DELETE FROM events
       WHERE id = $1`,
      [id]
    );

    await client.query("COMMIT");

    return { status: "deleted" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
