import type { UserRole } from "../../types";

export interface ISignup {
  name: string;
  email: string;
   password: string;
  role: UserRole;
}

export interface ILogin{
    email: string;
    password: string
}