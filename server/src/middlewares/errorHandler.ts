import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/appError.js";

export const notFoundHandler = (
  _req: Request,
  _res: Response,
  next: NextFunction
): void => {
  next(new AppError("接口不存在", 404, "NOT_FOUND"));
};

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  const appError = error instanceof AppError ? error : null;
  const statusCode = appError?.statusCode ?? 500;

  if (!appError) {
    console.error(error);
  }

  return res.status(statusCode).json({
    success: false,
    message: appError?.message ?? "服务器内部错误",
    code: appError?.code
  });
};

