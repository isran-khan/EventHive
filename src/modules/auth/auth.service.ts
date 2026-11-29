import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import config from "../../config";

import { AppError } from "../../utils/AppError";
import type { ILogin, ISignup } from "./auth.interface";
import { pool } from "../../config/db";

const signupUserIntoDB = async (payload: ISignup) => {
  const { name, email, password, role } = payload;
  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );

  if (result.rowCount === 0) {
    throw new AppError(409, "Email already registered");
  }

  return result.rows[0];
};

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password } = payload;

  const result = await pool.query(
    `SELECT id, name, email, password, role FROM users WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as SignOptions["expiresIn"],
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};