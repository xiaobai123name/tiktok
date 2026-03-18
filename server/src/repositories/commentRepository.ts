import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/db.js";
import type { AdminCommentItem, CommentItem } from "../types/models.js";

export const listCommentsByVideoId = async (
  videoId: number,
  currentUserId?: number,
  isAdmin?: boolean
): Promise<CommentItem[]> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       c.id,
       c.content,
       c.status,
       c.created_at AS createdAt,
       c.updated_at AS updatedAt,
       u.id AS userId,
       u.username,
       u.avatar_url AS avatarUrl
     FROM comments c
     INNER JOIN users u ON u.id = c.user_id
     WHERE c.video_id = ? AND c.status = 'visible'
     ORDER BY c.created_at DESC`,
    [videoId]
  );

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    status: row.status,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
    userId: row.userId,
    username: row.username,
    avatarUrl: row.avatarUrl,
    canDelete: Boolean(isAdmin || currentUserId === row.userId)
  }));
};

export const createComment = async (params: {
  userId: number;
  videoId: number;
  content: string;
}): Promise<CommentItem> => {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO comments (user_id, video_id, content, status)
     VALUES (?, ?, ?, 'visible')`,
    [params.userId, params.videoId, params.content]
  );

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       c.id,
       c.content,
       c.status,
       c.created_at AS createdAt,
       c.updated_at AS updatedAt,
       u.id AS userId,
       u.username,
       u.avatar_url AS avatarUrl
     FROM comments c
     INNER JOIN users u ON u.id = c.user_id
     WHERE c.id = ?
     LIMIT 1`,
    [result.insertId]
  );

  const row = rows[0];
  return {
    id: row.id,
    content: row.content,
    status: row.status,
    createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString(),
    userId: row.userId,
    username: row.username,
    avatarUrl: row.avatarUrl,
    canDelete: true
  };
};

export const getCommentOwner = async (
  commentId: number
): Promise<{ userId: number } | null> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT user_id AS userId FROM comments WHERE id = ? LIMIT 1",
    [commentId]
  );

  const row = rows[0];
  return row ? { userId: row.userId } : null;
};

export const softDeleteComment = async (commentId: number): Promise<void> => {
  await pool.execute(
    `UPDATE comments
     SET status = 'deleted',
         updated_at = NOW()
     WHERE id = ?`,
    [commentId]
  );
};

export const listAdminComments = async (): Promise<AdminCommentItem[]> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       c.id,
       c.content,
       c.status,
       c.created_at AS createdAt,
       u.username,
       v.id AS videoId,
       v.title AS videoTitle
     FROM comments c
     INNER JOIN users u ON u.id = c.user_id
     INNER JOIN videos v ON v.id = c.video_id
     WHERE c.status = 'visible'
     ORDER BY c.created_at DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    status: row.status,
    createdAt: new Date(row.createdAt).toISOString(),
    username: row.username,
    videoId: row.videoId,
    videoTitle: row.videoTitle
  }));
};
