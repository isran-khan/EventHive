import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { globalErrorHandler, notFound } from "./middleware/globalErrorHandler";
import sendResponse from "./utils/sendResponse";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app = express();

app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => {
  sendResponse(res,{
    statusCode : 200,
    success: true,
    message: "This Is Root Route",
    data: null,
  })
});

app.use("/api/v1/auth", authRoute)
app.use("/api/v1/events", eventRoute);

app.use("/api/v1/bookings", bookingRoute); 



app.use(notFound);
app.use(globalErrorHandler);

export default app;