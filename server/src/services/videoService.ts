import { toggleFavorite, toggleLike } from "../repositories/interactionRepository.js";
import {
  createVideo,
  deleteVideo,
  getVideoById,
  listAdminVideos,
  listFavoriteVideos,
  listFeedVideos,
  requireExistingVideo,
  updateVideo,
  updateVideoStatus
} from "../repositories/videoRepository.js";
import type { VideoStatus } from "../types/models.js";
import { AppError } from "../utils/appError.js";
import { splitTags } from "../utils/file.js";

const ensureVideoExists = async (videoId: number): Promise<void> => {
  try {
    await requireExistingVideo(videoId);
  } catch {
    throw new AppError("视频不存在", 404, "VIDEO_NOT_FOUND");
  }
};

const parseStatus = (value: string): VideoStatus => {
  if (value === "draft" || value === "published" || value === "archived") {
    return value;
  }
  throw new AppError("无效的视频状态", 400, "INVALID_STATUS");
};

export const getFeed = async (params: {
  userId?: number;
  cursorPublishedAt?: string;
  cursorId?: number;
  limit?: number;
}) => {
  const cursor =
    params.cursorPublishedAt && params.cursorId
      ? {
          publishedAt: params.cursorPublishedAt,
          id: params.cursorId
        }
      : undefined;

  return listFeedVideos({
    userId: params.userId,
    cursor,
    limit: params.limit ?? 5
  });
};

export const getVideoDetail = async (id: number, userId?: number) => {
  const video = await getVideoById(id, userId);
  if (!video) {
    throw new AppError("视频不存在或已下架", 404, "VIDEO_NOT_FOUND");
  }
  return video;
};

export const toggleVideoLike = async (userId: number, videoId: number) => {
  await ensureVideoExists(videoId);
  return toggleLike(userId, videoId);
};

export const toggleVideoFavorite = async (userId: number, videoId: number) => {
  await ensureVideoExists(videoId);
  return toggleFavorite(userId, videoId);
};

export const getFavoriteList = async (userId: number) => {
  return listFavoriteVideos(userId);
};

export const getAdminVideos = async (params: {
  search?: string;
  status?: string;
}) => {
  return listAdminVideos(params);
};

export const createAdminVideo = async (params: {
  title: string;
  description: string;
  tags: string;
  status: string;
  sortWeight: number;
  duration: number;
  videoUrl: string;
  coverUrl: string;
  createdBy: number;
}) => {
  if (!params.title.trim()) {
    throw new AppError("标题不能为空", 400, "INVALID_TITLE");
  }

  return createVideo({
    title: params.title.trim(),
    description: params.description.trim(),
    tags: splitTags(params.tags),
    status: parseStatus(params.status),
    sortWeight: params.sortWeight,
    duration: params.duration,
    videoUrl: params.videoUrl,
    coverUrl: params.coverUrl,
    createdBy: params.createdBy
  });
};

export const updateAdminVideo = async (
  videoId: number,
  params: {
    title: string;
    description: string;
    tags: string;
    status: string;
    sortWeight: number;
    duration: number;
    videoUrl?: string;
    coverUrl?: string;
  }
) => {
  await ensureVideoExists(videoId);
  await updateVideo(videoId, {
    title: params.title.trim(),
    description: params.description.trim(),
    tags: splitTags(params.tags),
    status: parseStatus(params.status),
    sortWeight: params.sortWeight,
    duration: params.duration,
    videoUrl: params.videoUrl,
    coverUrl: params.coverUrl
  });
};

export const patchAdminVideoStatus = async (videoId: number, status: string) => {
  await ensureVideoExists(videoId);
  await updateVideoStatus(videoId, parseStatus(status));
};

export const removeAdminVideo = async (videoId: number) => {
  let existing;
  try {
    existing = await requireExistingVideo(videoId);
  } catch {
    throw new AppError("视频不存在", 404, "VIDEO_NOT_FOUND");
  }

  await deleteVideo(videoId);
  return existing;
};

export const parseCursorId = (value: string | undefined): number | undefined => {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppError("无效的 cursorId", 400, "INVALID_CURSOR");
  }
  return parsed;
};

export const parseLimit = (value: string | undefined): number | undefined => {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new AppError("无效的 limit", 400, "INVALID_LIMIT");
  }
  return parsed;
};

export const parseFeedCursor = (
  cursorPublishedAt: string | undefined,
  cursorId: string | undefined
) => {
  const parsedId = parseCursorId(cursorId);
  if (cursorPublishedAt && !parsedId) {
    throw new AppError("游标参数不完整", 400, "INVALID_CURSOR");
  }

  return {
    cursorPublishedAt,
    cursorId: parsedId
  };
};

