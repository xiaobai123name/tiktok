import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket
} from "mysql2/promise";
import { pool } from "../config/db.js";
import type {
  AdminVideoItem,
  FavoriteItem,
  FeedCursor,
  PaginatedResult,
  VideoItem,
  VideoStatus
} from "../types/models.js";

const mapTags = (value: string | null): string[] =>
  value ? value.split("||").filter(Boolean) : [];

const videoGroupBy = `
  GROUP BY
    v.id,
    v.title,
    v.description,
    v.video_url,
    v.cover_url,
    v.duration,
    v.status,
    v.sort_weight,
    v.published_at,
    v.created_at,
    v.created_by,
    u.username,
    u.avatar_url
`;

const mapVideo = (row: RowDataPacket): VideoItem => ({
  id: row.id,
  title: row.title,
  description: row.description ?? "",
  videoUrl: row.videoUrl,
  coverUrl: row.coverUrl,
  duration: row.duration ?? 0,
  status: row.status,
  sortWeight: row.sortWeight ?? 0,
  publishedAt: row.publishedAt ? new Date(row.publishedAt).toISOString() : null,
  createdAt: new Date(row.createdAt).toISOString(),
  authorName: row.authorName,
  authorAvatarUrl: row.authorAvatarUrl,
  tags: mapTags(row.tags),
  likeCount: Number(row.likeCount ?? 0),
  favoriteCount: Number(row.favoriteCount ?? 0),
  commentCount: Number(row.commentCount ?? 0),
  liked: Boolean(row.liked),
  favorited: Boolean(row.favorited)
});

const feedSelect = (userId?: number): string => `
  SELECT
    v.id,
    v.title,
    v.description,
    v.video_url AS videoUrl,
    v.cover_url AS coverUrl,
    v.duration,
    v.status,
    v.sort_weight AS sortWeight,
    v.published_at AS publishedAt,
    v.created_at AS createdAt,
    v.created_by AS createdBy,
    u.username AS authorName,
    u.avatar_url AS authorAvatarUrl,
    GROUP_CONCAT(DISTINCT vt.tag_name ORDER BY vt.tag_name SEPARATOR '||') AS tags,
    COUNT(DISTINCT l.id) AS likeCount,
    COUNT(DISTINCT f.id) AS favoriteCount,
    COUNT(DISTINCT CASE WHEN c.status = 'visible' THEN c.id END) AS commentCount,
    MAX(CASE WHEN ul.id IS NULL THEN 0 ELSE 1 END) AS liked,
    MAX(CASE WHEN uf.id IS NULL THEN 0 ELSE 1 END) AS favorited
  FROM videos v
  INNER JOIN users u ON u.id = v.created_by
  LEFT JOIN video_tags vt ON vt.video_id = v.id
  LEFT JOIN likes l ON l.video_id = v.id
  LEFT JOIN favorites f ON f.video_id = v.id
  LEFT JOIN comments c ON c.video_id = v.id
  LEFT JOIN likes ul ON ul.video_id = v.id AND ul.user_id = ${userId ?? 0}
  LEFT JOIN favorites uf ON uf.video_id = v.id AND uf.user_id = ${userId ?? 0}
`;

export const listFeedVideos = async (params: {
  userId?: number;
  limit: number;
  cursor?: FeedCursor;
}): Promise<PaginatedResult<VideoItem>> => {
  const limit = Math.min(Math.max(params.limit, 1), 10);
  const cursorCondition = params.cursor
    ? "AND (v.published_at < ? OR (v.published_at = ? AND v.id < ?))"
    : "";

  const bindings = params.cursor
    ? [
        params.cursor.publishedAt,
        params.cursor.publishedAt,
        params.cursor.id,
        limit + 1
      ]
    : [limit + 1];

  const [rows] = await pool.query<RowDataPacket[]>(
    `${feedSelect(params.userId)}
     WHERE v.status = 'published' AND v.published_at IS NOT NULL
     ${cursorCondition}
     ${videoGroupBy}
     ORDER BY v.published_at DESC, v.id DESC
     LIMIT ?`,
    bindings
  );

  const slicedRows = rows.slice(0, limit);
  const items = slicedRows.map(mapVideo);
  const last = items.at(-1);

  return {
    items,
    hasMore: rows.length > limit,
    nextCursor:
      rows.length > limit && last?.publishedAt
        ? { publishedAt: last.publishedAt, id: last.id }
        : null
  };
};

export const getVideoById = async (
  id: number,
  userId?: number
): Promise<VideoItem | null> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${feedSelect(userId)}
     WHERE v.id = ? AND v.status = 'published'
     ${videoGroupBy}
     LIMIT 1`,
    [id]
  );

  const row = rows[0];
  return row ? mapVideo(row) : null;
};

export const requireExistingVideo = async (
  id: number
): Promise<{ id: number; videoUrl: string; coverUrl: string; status: VideoStatus }> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, video_url AS videoUrl, cover_url AS coverUrl, status
     FROM videos
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  const row = rows[0];
  if (!row) {
    throw new Error("VIDEO_NOT_FOUND");
  }

  return {
    id: row.id,
    videoUrl: row.videoUrl,
    coverUrl: row.coverUrl,
    status: row.status
  };
};

export const listFavoriteVideos = async (
  userId: number
): Promise<FavoriteItem[]> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT feed.*, fav.created_at AS favoritedAt
     FROM (
       ${feedSelect(userId)}
       WHERE v.status = 'published'
       ${videoGroupBy}
     ) AS feed
     INNER JOIN favorites fav ON fav.video_id = feed.id AND fav.user_id = ?
     ORDER BY fav.created_at DESC`,
    [userId]
  );

  return rows.map((row) => ({
    ...mapVideo(row),
    favoritedAt: new Date(row.favoritedAt).toISOString()
  }));
};

export const listAdminVideos = async (params: {
  search?: string;
  status?: string;
}): Promise<AdminVideoItem[]> => {
  const bindings: string[] = [];
  const conditions: string[] = ["1 = 1"];

  if (params.search) {
    conditions.push("v.title LIKE ?");
    bindings.push(`%${params.search}%`);
  }

  if (params.status && params.status !== "all") {
    conditions.push("v.status = ?");
    bindings.push(params.status);
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    `${feedSelect()}
     WHERE ${conditions.join(" AND ")}
     ${videoGroupBy}
     ORDER BY v.created_at DESC`,
    bindings
  );

  return rows.map((row) => ({
    ...mapVideo(row),
    createdBy: row.createdBy
  }));
};

const upsertTags = async (
  connection: PoolConnection,
  videoId: number,
  tags: string[]
): Promise<void> => {
  await connection.execute("DELETE FROM video_tags WHERE video_id = ?", [videoId]);

  if (tags.length === 0) {
    return;
  }

  const values = tags.map((tag) => [videoId, tag]);
  await connection.query(
    "INSERT INTO video_tags (video_id, tag_name) VALUES ?",
    [values]
  );
};

export const createVideo = async (params: {
  title: string;
  description: string;
  tags: string[];
  status: VideoStatus;
  sortWeight: number;
  duration: number;
  videoUrl: string;
  coverUrl: string;
  createdBy: number;
}): Promise<number> => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const publishedAt = params.status === "published" ? new Date() : null;
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO videos
       (title, description, video_url, cover_url, duration, status, sort_weight, created_by, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        params.title,
        params.description,
        params.videoUrl,
        params.coverUrl,
        params.duration,
        params.status,
        params.sortWeight,
        params.createdBy,
        publishedAt
      ]
    );

    await upsertTags(connection, result.insertId, params.tags);
    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateVideo = async (
  id: number,
  params: {
    title: string;
    description: string;
    tags: string[];
    status: VideoStatus;
    sortWeight: number;
    duration: number;
    videoUrl?: string;
    coverUrl?: string;
  }
): Promise<void> => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [currentRows] = await connection.query<RowDataPacket[]>(
      "SELECT published_at AS publishedAt FROM videos WHERE id = ? LIMIT 1",
      [id]
    );

    const current = currentRows[0];
    const publishedAt =
      params.status === "published"
        ? current?.publishedAt ?? new Date()
        : null;

    await connection.execute(
      `UPDATE videos
       SET title = ?,
           description = ?,
           video_url = COALESCE(?, video_url),
           cover_url = COALESCE(?, cover_url),
           duration = ?,
           status = ?,
           sort_weight = ?,
           published_at = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [
        params.title,
        params.description,
        params.videoUrl ?? null,
        params.coverUrl ?? null,
        params.duration,
        params.status,
        params.sortWeight,
        publishedAt,
        id
      ]
    );

    await upsertTags(connection, id, params.tags);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const updateVideoStatus = async (
  id: number,
  status: VideoStatus
): Promise<void> => {
  await pool.execute(
    `UPDATE videos
     SET status = ?,
         published_at = CASE
           WHEN ? = 'published' AND published_at IS NULL THEN NOW()
           WHEN ? <> 'published' THEN NULL
           ELSE published_at
         END,
         updated_at = NOW()
     WHERE id = ?`,
    [status, status, status, id]
  );
};

export const deleteVideo = async (id: number): Promise<void> => {
  await pool.execute("DELETE FROM videos WHERE id = ?", [id]);
};
