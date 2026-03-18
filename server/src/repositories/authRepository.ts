import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { pool } from "../config/db.js";
import type { AuthUser, UserRecord } from "../types/models.js";

const toAuthUser = (row: RowDataPacket): AuthUser => ({
  id: row.id,
  username: row.username,
  email: row.email,
  avatarUrl: row.avatar_url,
  role: row.role,
  favoriteCount: row.favoriteCount,
  commentCount: row.commentCount
});

export const findUserByEmailOrUsername = async (
  identifier: string
): Promise<UserRecord | null> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, username, email, avatar_url, role, password_hash
     FROM users
     WHERE email = ? OR username = ?
     LIMIT 1`,
    [identifier, identifier]
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    email: row.email,
    avatarUrl: row.avatar_url,
    role: row.role,
    passwordHash: row.password_hash
  };
};

export const findDuplicateUser = async (
  username: string,
  email: string
): Promise<{ usernameExists: boolean; emailExists: boolean }> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       MAX(CASE WHEN username = ? THEN 1 ELSE 0 END) AS usernameExists,
       MAX(CASE WHEN email = ? THEN 1 ELSE 0 END) AS emailExists
     FROM users`,
    [username, email]
  );

  const row = rows[0];
  return {
    usernameExists: Boolean(row?.usernameExists),
    emailExists: Boolean(row?.emailExists)
  };
};

export const createUser = async (params: {
  username: string;
  email: string;
  passwordHash: string;
  role?: "user" | "admin";
}): Promise<AuthUser> => {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES (?, ?, ?, ?)`,
    [params.username, params.email, params.passwordHash, params.role ?? "user"]
  );

  return {
    id: result.insertId,
    username: params.username,
    email: params.email,
    avatarUrl: null,
    role: params.role ?? "user"
  };
};

export const getUserById = async (id: number): Promise<AuthUser | null> => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       u.id,
       u.username,
       u.email,
       u.avatar_url,
       u.role,
       COUNT(DISTINCT f.id) AS favoriteCount,
       COUNT(DISTINCT CASE WHEN c.status = 'visible' THEN c.id END) AS commentCount
     FROM users u
     LEFT JOIN favorites f ON f.user_id = u.id
     LEFT JOIN comments c ON c.user_id = u.id
     WHERE u.id = ?
     GROUP BY u.id
     LIMIT 1`,
    [id]
  );

  const row = rows[0];
  return row ? toAuthUser(row) : null;
};

