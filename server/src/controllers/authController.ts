import type { Request, Response } from "express";
import { getCurrentUser, login, register } from "../services/authService.js";
import { AppError } from "../utils/appError.js";
import { sendSuccess } from "../utils/response.js";

export const registerController = async (req: Request, res: Response) => {
  const { username = "", email = "", password = "" } = req.body as Record<
    string,
    string
  >;

  if (!username.trim() || !email.trim() || password.length < 6) {
    throw new AppError("请填写有效的用户名、邮箱和至少 6 位密码", 400, "INVALID_INPUT");
  }

  const result = await register({
    username: username.trim(),
    email: email.trim().toLowerCase(),
    password
  });

  return sendSuccess(res, result, "注册成功", 201);
};

export const loginController = async (req: Request, res: Response) => {
  const { emailOrUsername = "", password = "" } = req.body as Record<
    string,
    string
  >;

  if (!emailOrUsername.trim() || !password) {
    throw new AppError("请输入账号和密码", 400, "INVALID_INPUT");
  }

  const result = await login({
    emailOrUsername: emailOrUsername.trim(),
    password
  });

  return sendSuccess(res, result, "登录成功");
};

export const meController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("请先登录", 401, "UNAUTHORIZED");
  }

  const user = await getCurrentUser(req.user.id);
  return sendSuccess(res, user);
};

export const logoutController = async (_req: Request, res: Response) => {
  return sendSuccess(res, { ok: true }, "已退出登录");
};

