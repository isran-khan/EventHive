import { Router } from "express";
import auth from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { eventController } from "./event.controller";
import { createEventSchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth("organizer"),
  validate(createEventSchema),
  eventController.createEvent,
);

export const eventRoute = router;