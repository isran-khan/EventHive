import { PoolClient } from "pg";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { ICreateEvent, IUpdateEvent } from "./event.interface";
import withTransaction from "../../utils/withTreansaction";


const createEventIntoDB = async (payload: ICreateEvent, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  
  const result = await pool.query(
    `
      INSERT INTO events
        (title, description, category, date, location,
         total_seats, available_seats, price, organizer_id)
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
    `,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  const values: string[] = [];
  let where = "";

  if (search) {
   
    values.push(`%${search.replace(/[\\%_]/g, "\\$&")}%`);
    where = "WHERE title ILIKE $1 OR description ILIKE $1";
  }

  const result = await pool.query(
    `SELECT * FROM events ${where} ORDER BY created_at DESC, id DESC`,
    values,
  );

  return result.rows;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `
      SELECT
        e.id, e.title, e.description, e.category, e.date, e.location,
        e.total_seats, e.available_seats, e.price, e.organizer_id,
        json_build_object('id', u.id, 'name', u.name, 'email', u.email)
          AS organizer,
        e.created_at, e.updated_at
      FROM events e
      JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1
    `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
};


const lockOwnedEvent = async (client: PoolClient, id: number, userId: number) => {
  const result = await client.query(
    `SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE`,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }
  if (result.rows[0].organizer_id !== userId) {
    throw new AppError(403, "You do not have permission to perform this action");
  }
};

const updateEventIntoDB = async (
  id: number,
  userId: number,
  payload: IUpdateEvent,
) =>
  withTransaction(async (client) => {
    await lockOwnedEvent(client, id, userId);

    const changes: Record<string, string | number> = { ...payload };

    if (payload.total_seats !== undefined) {
      const sold = await client.query(
        `
          SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
          FROM bookings
          WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );
      const available = payload.total_seats - sold.rows[0].sold;

      if (available < 0) {
        throw new AppError(400, "total_seats cannot be lower than tickets already sold");
      }
      changes.available_seats = available;
    }

    
    const columns = Object.keys(changes);
    const setClause = columns.map((column, i) => `${column} = $${i + 1}`).join(", ");

    const result = await client.query(
      `UPDATE events SET ${setClause} WHERE id = $${columns.length + 1} RETURNING *`,
      [...Object.values(changes), id],
    );

    return result.rows[0];
  });

const deleteEventFromDB = async (id: number, userId: number) =>
  withTransaction(async (client) => {
    await lockOwnedEvent(client, id, userId);

    const confirmed = await client.query(
      `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
      [id],
    );

    if (confirmed.rowCount) {
      throw new AppError(400, "Cannot delete an event with confirmed bookings");
    }

   
    await client.query(`DELETE FROM events WHERE id = $1`, [id]);
  });

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};