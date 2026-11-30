import type {
  NextFunction,
  Request,
  Response,
} from "express";

import parseId from "../../utils/parseId";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";

const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await eventService.createEventIntoDB(
      req.body,
      req.user!.id,
    );

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};

const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { search } = req.query;

    const result = await eventService.getAllEventsFromDB(
      typeof search === "string" ? search.trim() : undefined,
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Events retrived successfully",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};

const getSingleEvent = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await eventService.getSingleEventFromDB(
      parseId(req.params.id),
    );

    sendResponse(res, {
      statusCode: 200,
      success: true,
      message: "Event retrived successfully",
      data: result,
    });
  } catch (error: unknown) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
};