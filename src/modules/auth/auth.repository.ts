
import { pool } from "../../config/database.js";

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
  created_at: Date;
  updated_at: Date;
}

export const findUserByEmail = async (
  email: string
): Promise<UserRecord | undefined> => {
  const result = await pool.query<UserRecord>(
    `SELECT id, name, email, password, role, created_at, updated_at
     FROM users
     WHERE email = $1`,
    [email]
  );

  return result.rows[0];
};

export const createUser = async (
  name: string,
  email: string,
  hashedPassword: string,
  role: "attendee" | "organizer"
): Promise<UserRecord> => {
  const result = await pool.query<UserRecord>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, password, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );

  return result.rows[0]!;
};
