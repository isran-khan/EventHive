import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import config from "../config";
import type { UserRole } from "../types";
import { AppError } from "../utils/AppError";

const auth =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "").trim();

    if (!token) {
      throw new AppError(401, "Unauthorized access");
    }

    let decoded: { id: number; role: UserRole };
    try {
      decoded = jwt.verify(token, config.jwt_secret) as typeof decoded;
    } catch {
      throw new AppError(401, "Invalid or expired token");
    }

    if (roles.length > 0 && !roles.includes(decoded.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  };

export default auth;