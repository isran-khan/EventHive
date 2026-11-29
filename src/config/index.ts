import dotenv from "dotenv";

dotenv.config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv : process.env.NODE_ENV,
  database_url: process.env.DATABASE_URL as string,
  jwt_secret: process.env.JWT_SECRET as string,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d",
};

export default config;