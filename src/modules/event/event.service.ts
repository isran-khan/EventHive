import { pool } from "../../config/db";
import { ICreateEvent } from "./event.interface";

const createEventIntoDB = async( payload: ICreateEvent, organizerId: number)=>{
    const { title, description, category, date, location, total_seats, price } =
    payload;

    const result =await pool.query(`
            INSERT INTO events(title, description, category, date, location,
         total_seats, available_seats, price, organizer_id)
      VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
      RETURNING *
        `,[title, description, category, date, location, total_seats, price, organizerId],
    )
     return result.rows[0];
}

const getAllEventsFromDB = async (search?: string) => {
  const values: string[] = [];
  let where = "";

  if (search) {
    // Treat %, _ and \ typed by the user as normal characters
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
}

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB 

};