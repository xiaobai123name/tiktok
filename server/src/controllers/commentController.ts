import type { Request, Response } from "express";
import {
  addComment,
  deleteCommentByUser,
  getAdminCommentList,
  getComments
} from "../services/commentService.js";
import { AppError } from "../utils/appError.js";
import { sendSuccess } from "../utils/response.js";

export const listCommentsController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!Number.isFinite(videoId)) {
    throw new AppError("无效的视频 ID", 400, "INVALID_VIDEO_ID");
  }

  const data = await getComments(videoId, req.user?.id, req.user?.role === "admin");
  return sendSuccess(res, data);
};

export const createCommentController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!req.user || !Number.isFinite(videoId)) {
    throw new AppError("无效请求", 400, "INVALID_REQUEST");
  }

  const data = await addComment({
    userId: req.user.id,
    videoId,
    content: String(req.body.content ?? "")
  });

  return sendSuccess(res, data, "评论成功", 201);
};

export const deleteCommentController = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);
  if (!req.user || !Number.isFinite(commentId)) {
    throw new AppError("无效请求", 400, "INVALID_REQUEST");
  }

  await deleteCommentByUser(commentId, req.user.id, req.user.role === "admin");
  return sendSuccess(res, { id: commentId }, "评论已删除");
};

export const listAdminCommentsController = async (_req: Request, res: Response) => {
  const data = await getAdminCommentList();
  return sendSuccess(res, data);
};

export const deleteAdminCommentController = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);
  if (!req.user || !Number.isFinite(commentId)) {
    throw new AppError("无效请求", 400, "INVALID_REQUEST");
  }

  await deleteCommentByUser(commentId, req.user.id, true);
  return sendSuccess(res, { id: commentId }, "评论已删除");
};
