export type Role = "user" | "admin";
export type VideoStatus = "draft" | "published" | "archived";
export type CommentStatus = "visible" | "deleted";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: Role;
  favoriteCount?: number;
  commentCount?: number;
}

export interface UserRecord extends AuthUser {
  passwordHash: string;
}

export interface FeedCursor {
  publishedAt: string;
  id: number;
}

export interface VideoItem {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  coverUrl: string;
  duration: number;
  status: VideoStatus;
  sortWeight: number;
  publishedAt: string | null;
  createdAt: string;
  authorName: string;
  authorAvatarUrl: string | null;
  tags: string[];
  likeCount: number;
  favoriteCount: number;
  commentCount: number;
  liked: boolean;
  favorited: boolean;
}

export interface CommentItem {
  id: number;
  content: string;
  status: CommentStatus;
  createdAt: string;
  updatedAt: string;
  userId: number;
  username: string;
  avatarUrl: string | null;
  canDelete: boolean;
}

export interface FavoriteItem extends VideoItem {
  favoritedAt: string;
}

export interface AdminVideoItem extends VideoItem {
  createdBy: number;
}

export interface AdminCommentItem {
  id: number;
  content: string;
  status: CommentStatus;
  createdAt: string;
  username: string;
  videoId: number;
  videoTitle: string;
}

export interface PaginatedResult<T> {
  items: T[];
  nextCursor: FeedCursor | null;
  hasMore: boolean;
}

