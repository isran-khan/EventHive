import type { Request, Response,  NextFunction } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.signupUserIntoDB(req.body);

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: "user registered successfully!!",
    data: result,
  });
  } catch (error) {
    next(error);
  }
};

export const authController = {
  signup,
};