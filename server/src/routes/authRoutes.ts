import { Router } from "express";
import {
  loginController,
  logoutController,
  meController,
  registerController
} from "../controllers/authController.js";
import { requireAuth } from "../middlewares/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authRouter = Router();

authRouter.post("/register", asyncHandler(registerController));
authRouter.post("/login", asyncHandler(loginController));
authRouter.get("/me", requireAuth, asyncHandler(meController));
authRouter.post("/logout", asyncHandler(logoutController));

