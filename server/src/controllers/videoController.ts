import type { Request, Response } from "express";
import { AppError } from "../utils/appError.js";
import { removeFileIfExists } from "../utils/file.js";
import { sendSuccess } from "../utils/response.js";
import {
  createAdminVideo,
  getAdminVideos,
  getFavoriteList,
  getFeed,
  getVideoDetail,
  parseFeedCursor,
  parseLimit,
  patchAdminVideoStatus,
  removeAdminVideo,
  toggleVideoFavorite,
  toggleVideoLike,
  updateAdminVideo
} from "../services/videoService.js";

const buildPublicFilePath = (file: Express.Multer.File | undefined): string | undefined => {
  if (!file) {
    return undefined;
  }

  if (file.fieldname === "videoFile") {
    return `/uploads/videos/${file.filename}`;
  }

  return `/uploads/covers/${file.filename}`;
};

export const listVideosController = async (req: Request, res: Response) => {
  const { cursorPublishedAt, cursorId } = parseFeedCursor(
    req.query.cursorPublishedAt as string | undefined,
    req.query.cursorId as string | undefined
  );

  const data = await getFeed({
    userId: req.user?.id,
    cursorPublishedAt,
    cursorId,
    limit: parseLimit(req.query.limit as string | undefined)
  });

  return sendSuccess(res, data);
};

export const getVideoController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!Number.isFinite(videoId)) {
    throw new AppError("无效的视频 ID", 400, "INVALID_VIDEO_ID");
  }

  const data = await getVideoDetail(videoId, req.user?.id);
  return sendSuccess(res, data);
};

export const toggleLikeController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!req.user || !Number.isFinite(videoId)) {
    throw new AppError("无效请求", 400, "INVALID_REQUEST");
  }

  const data = await toggleVideoLike(req.user.id, videoId);
  return sendSuccess(res, data);
};

export const toggleFavoriteController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!req.user || !Number.isFinite(videoId)) {
    throw new AppError("无效请求", 400, "INVALID_REQUEST");
  }

  const data = await toggleVideoFavorite(req.user.id, videoId);
  return sendSuccess(res, data);
};

export const listFavoritesController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("请先登录", 401, "UNAUTHORIZED");
  }

  const data = await getFavoriteList(req.user.id);
  return sendSuccess(res, data);
};

export const listAdminVideosController = async (req: Request, res: Response) => {
  const data = await getAdminVideos({
    search: req.query.search as string | undefined,
    status: req.query.status as string | undefined
  });

  return sendSuccess(res, data);
};

export const createAdminVideoController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("请先登录", 401, "UNAUTHORIZED");
  }

  const files = req.files as
    | {
        videoFile?: Express.Multer.File[];
        coverFile?: Express.Multer.File[];
      }
    | undefined;

  const videoFile = files?.videoFile?.[0];
  const coverFile = files?.coverFile?.[0];

  if (!videoFile || !coverFile) {
    throw new AppError("视频文件和封面均为必填", 400, "MISSING_FILES");
  }

  const videoId = await createAdminVideo({
    title: String(req.body.title ?? ""),
    description: String(req.body.description ?? ""),
    tags: String(req.body.tags ?? ""),
    status: String(req.body.status ?? "draft"),
    sortWeight: Number(req.body.sortWeight ?? 0),
    duration: Number(req.body.duration ?? 0),
    videoUrl: buildPublicFilePath(videoFile) ?? "",
    coverUrl: buildPublicFilePath(coverFile) ?? "",
    createdBy: req.user.id
  });

  return sendSuccess(res, { id: videoId }, "上传成功", 201);
};

export const updateAdminVideoController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!Number.isFinite(videoId)) {
    throw new AppError("无效的视频 ID", 400, "INVALID_VIDEO_ID");
  }

  const files = req.files as
    | {
        videoFile?: Express.Multer.File[];
        coverFile?: Express.Multer.File[];
      }
    | undefined;

  await updateAdminVideo(videoId, {
    title: String(req.body.title ?? ""),
    description: String(req.body.description ?? ""),
    tags: String(req.body.tags ?? ""),
    status: String(req.body.status ?? "draft"),
    sortWeight: Number(req.body.sortWeight ?? 0),
    duration: Number(req.body.duration ?? 0),
    videoUrl: buildPublicFilePath(files?.videoFile?.[0]),
    coverUrl: buildPublicFilePath(files?.coverFile?.[0])
  });

  return sendSuccess(res, { id: videoId }, "更新成功");
};

export const patchAdminVideoStatusController = async (
  req: Request,
  res: Response
) => {
  const videoId = Number(req.params.id);
  if (!Number.isFinite(videoId)) {
    throw new AppError("无效的视频 ID", 400, "INVALID_VIDEO_ID");
  }

  await patchAdminVideoStatus(videoId, String(req.body.status ?? ""));
  return sendSuccess(res, { id: videoId }, "状态已更新");
};

export const deleteAdminVideoController = async (req: Request, res: Response) => {
  const videoId = Number(req.params.id);
  if (!Number.isFinite(videoId)) {
    throw new AppError("无效的视频 ID", 400, "INVALID_VIDEO_ID");
  }

  const removed = await removeAdminVideo(videoId);
  await Promise.all([
    removeFileIfExists(removed.videoUrl),
    removeFileIfExists(removed.coverUrl)
  ]);

  return sendSuccess(res, { id: videoId }, "视频已删除");
};

