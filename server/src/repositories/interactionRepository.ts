import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/db.js";

export const toggleLike = async (
  userId: number,
  videoId: number
): Promise<{ liked: boolean; likeCount: number }> => {
  const [insertResult] = await pool.execute<ResultSetHeader>(
    "INSERT IGNORE INTO likes (user_id, video_id) VALUES (?, ?)",
    [userId, videoId]
  );

  const liked = insertResult.affectedRows > 0;
  if (!liked) {
    await pool.execute("DELETE FROM likes WHERE user_id = ? AND video_id = ?", [
      userId,
      videoId
    ]);
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS count FROM likes WHERE video_id = ?",
    [videoId]
  );

  return {
    liked,
    likeCount: Number(rows[0]?.count ?? 0)
  };
};

export const toggleFavorite = async (
  userId: number,
  videoId: number
): Promise<{ favorited: boolean; favoriteCount: number }> => {
  const [insertResult] = await pool.execute<ResultSetHeader>(
    "INSERT IGNORE INTO favorites (user_id, video_id) VALUES (?, ?)",
    [userId, videoId]
  );

  const favorited = insertResult.affectedRows > 0;
  if (!favorited) {
    await pool.execute(
      "DELETE FROM favorites WHERE user_id = ? AND video_id = ?",
      [userId, videoId]
    );
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS count FROM favorites WHERE video_id = ?",
    [videoId]
  );

  return {
    favorited,
    favoriteCount: Number(rows[0]?.count ?? 0)
  };
};

