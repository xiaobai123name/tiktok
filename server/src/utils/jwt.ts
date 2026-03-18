import jwt, { type SignOptions } from "jsonwebtoken";
import type { AuthUser } from "../types/models.js";
import { env } from "../config/env.js";

interface TokenPayload {
  id: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: AuthUser["role"];
}

export const signToken = (user: AuthUser): string => {
  const payload: TokenPayload = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    role: user.role
  };

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"]
  });
};

export const verifyToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
};
