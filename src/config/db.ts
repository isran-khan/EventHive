import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { Pool } from "pg";
import config from ".";

setDefaultAutoSelectFamilyAttemptTimeout(2000);

export const pool = new Pool({
connectionString: config.database_url,
ssl:{rejectUnauthorized  : false}

})

export const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(100) NOT NULL CHECK (length(trim(name)) > 0),
        email       VARCHAR(255) NOT NULL UNIQUE,
        password    TEXT         NOT NULL,
        role        VARCHAR(20)  NOT NULL DEFAULT 'attendee'
                    CHECK (role IN ('attendee', 'organizer')),
        created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
        updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
      )
    `);
    

    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id               SERIAL PRIMARY KEY,
        title            VARCHAR(255)  NOT NULL CHECK (length(trim(title)) > 0),
        description      TEXT          NOT NULL CHECK (length(trim(description)) > 0),
        category         VARCHAR(100)  NOT NULL CHECK (length(trim(category)) > 0),
        date             TIMESTAMPTZ   NOT NULL,
        location         VARCHAR(255)  NOT NULL CHECK (length(trim(location)) > 0),
        total_seats      INTEGER       NOT NULL CHECK (total_seats > 0),
        available_seats  INTEGER       NOT NULL,
        price            NUMERIC(10,2) NOT NULL CHECK (price >= 0),
        organizer_id     INTEGER       NOT NULL REFERENCES users(id),
        created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
        updated_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
        CHECK (available_seats >= 0 AND available_seats <= total_seats)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id              SERIAL PRIMARY KEY,
        event_id        INTEGER       NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id     INTEGER       NOT NULL REFERENCES users(id),
        tickets_booked  INTEGER       NOT NULL CHECK (tickets_booked > 0),
        total_price     NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
        status          VARCHAR(20)   NOT NULL DEFAULT 'confirmed'
                        CHECK (status IN ('confirmed', 'cancelled')),
        created_at      TIMESTAMPTZ   NOT NULL DEFAULT now(),
        updated_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);
      CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id ON bookings(attendee_id);
    `);

    await pool.query(`
      CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = now();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      CREATE OR REPLACE TRIGGER users_set_updated_at
        BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      CREATE OR REPLACE TRIGGER events_set_updated_at
        BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION set_updated_at();

      CREATE OR REPLACE TRIGGER bookings_set_updated_at
        BEFORE UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    `);

    console.log("Database is Connected");
  } catch (error) {
    console.error("Database init failed:", error);
    process.exit(1);
  }
};