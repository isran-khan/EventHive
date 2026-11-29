import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { ISignup } from "./auth.interface";
import bcrypt from "bcrypt";

const signupUserIntoDB= async (payload : ISignup)=>{
    const {name, email, password, role} = payload;
    const hashedPassword = await bcrypt.hash(password,10);

    const result = await pool.query(
    `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );
  if(result. rowCount === 0){
    throw new AppError(409,"email already register")
  }
  return result.rows[0];

}
export const authService = {
  signupUserIntoDB,
};