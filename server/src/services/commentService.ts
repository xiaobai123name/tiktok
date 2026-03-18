import {
  createComment,
  getCommentOwner,
  listAdminComments,
  listCommentsByVideoId,
  softDeleteComment
} from "../repositories/commentRepository.js";
import { requireExistingVideo } from "../repositories/videoRepository.js";
import { AppError } from "../utils/appError.js";

const sanitizeComment = (value: string): string => value.replace(/\s+/g, " ").trim();

export const getComments = async (
  videoId: number,
  currentUserId?: number,
  isAdmin?: boolean
) => {
  await requireExistingVideo(videoId).catch(() => {
    throw new AppError("视频不存在", 404, "VIDEO_NOT_FOUND");
  });

  return listCommentsByVideoId(videoId, currentUserId, isAdmin);
};

export const addComment = async (params: {
  userId: number;
  videoId: number;
  content: string;
}) => {
  const content = sanitizeComment(params.content);
  if (content.length < 1 || content.length > 500) {
    throw new AppError("评论长度需在 1 到 500 个字符之间", 400, "INVALID_COMMENT");
  }

  await requireExistingVideo(params.videoId).catch(() => {
    throw new AppError("视频不存在", 404, "VIDEO_NOT_FOUND");
  });

  return createComment({
    userId: params.userId,
    videoId: params.videoId,
    content
  });
};

export const deleteCommentByUser = async (
  commentId: number,
  currentUserId: number,
  isAdmin: boolean
) => {
  const owner = await getCommentOwner(commentId);
  if (!owner) {
    throw new AppError("评论不存在", 404, "COMMENT_NOT_FOUND");
  }

  if (!isAdmin && owner.userId !== currentUserId) {
    throw new AppError("只能删除自己的评论", 403, "COMMENT_FORBIDDEN");
  }

  await softDeleteComment(commentId);
};

export const getAdminCommentList = async () => {
  return listAdminComments();
};
