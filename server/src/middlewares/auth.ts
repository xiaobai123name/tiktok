import type { NextFunction, Request, Response } from "express";
import { verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/appError.js";

const readToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return null;
  }
  return header.slice(7);
};

export const optionalAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const token = readToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    req.user = verifyToken(token);
  } catch {
    req.user = undefined;
  }

  next();
};

export const requireAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const token = readToken(req);
  if (!token) {
    next(new AppError("请先登录", 401, "UNAUTHORIZED"));
    return;
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch {
    next(new AppError("登录状态已失效，请重新登录", 401, "TOKEN_EXPIRED"));
  }
};

export const requireAdmin = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    next(new AppError("请先登录", 401, "UNAUTHORIZED"));
    return;
  }

  if (req.user.role !== "admin") {
    next(new AppError("无权限访问管理接口", 403, "FORBIDDEN"));
    return;
  }

  next();
};

