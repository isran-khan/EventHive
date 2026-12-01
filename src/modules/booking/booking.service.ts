import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import withTransaction from "../../utils/withTreansaction";

import { ICreateBooking } from "./booking.interface";


const createBookingIntoDB = async (payload: ICreateBooking, userId: number) =>
  withTransaction(async (client) => {
    const { event_id, tickets_booked } = payload;
    const eventResult = await client.query(
      `
        SELECT organizer_id, available_seats, date <= now() AS has_passed
        FROM events
        WHERE id = $1
        FOR UPDATE
      `,
      [event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book their own events");
    }
    if (event.has_passed) {
      throw new AppError(400, "Event has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      `UPDATE events SET available_seats = available_seats - $1 WHERE id = $2`,
      [tickets_booked, event_id],
    );

    
    const result = await client.query(
      `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
        SELECT id, $2::int, $3::int, price * $3::int
        FROM events
        WHERE id = $1
        RETURNING *
      `,
      [event_id, userId, tickets_booked],
    );

    return result.rows[0];
  });

const getMyBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
      SELECT
        b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
        e.id AS event_id, e.title, e.date, e.location
      FROM bookings b
      JOIN events e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId],
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingInDB = async (id: number, userId: number) =>
  withTransaction(async (client) => {
    
    const found = await client.query(
      `
        SELECT b.event_id, b.attendee_id, b.tickets_booked, b.status,
               e.date <= now() AS has_passed
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.id = $1
        FOR UPDATE
      `,
      [id],
    );
    const booking = found.rows[0];

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You do not have permission to perform this action");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    if (booking.has_passed) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    const result = await client.query(
      `UPDATE bookings SET status = 'cancelled' WHERE id = $1 RETURNING *`,
      [id],
    );

    await client.query(
      `UPDATE events SET available_seats = available_seats + $1 WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    return result.rows[0];
  });

export const bookingService = {
  createBookingIntoDB,
  getMyBookingsFromDB,
  cancelBookingInDB,
};