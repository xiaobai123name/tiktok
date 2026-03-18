import { Router } from "express";
import {
  createCommentController,
  deleteAdminCommentController,
  deleteCommentController,
  listAdminCommentsController,
  listCommentsController
} from "../controllers/commentController.js";
import { optionalAuth, requireAdmin, requireAuth } from "../middlewares/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const commentRouter = Router();
export const standaloneCommentRouter = Router();
export const adminCommentRouter = Router();

commentRouter.get("/:id/comments", optionalAuth, asyncHandler(listCommentsController));
commentRouter.post("/:id/comments", requireAuth, asyncHandler(createCommentController));

standaloneCommentRouter.delete("/:id", requireAuth, asyncHandler(deleteCommentController));

adminCommentRouter.use(requireAuth, requireAdmin);
adminCommentRouter.get("/", asyncHandler(listAdminCommentsController));
adminCommentRouter.delete("/:id", asyncHandler(deleteAdminCommentController));

