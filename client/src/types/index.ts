export interface User {
  id: number;
  username: string;
  email: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  favoriteCount?: number;
  commentCount?: number;
}

export interface FeedCursor {
  publishedAt: string;
  id: number;
}

export interface Video {
  id: number;
  title: string;
  description: string;
  videoUrl: string;
  coverUrl: string;
  duration: number;
  status: "draft" | "published" | "archived";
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

export interface Comment {
  id: number;
  content: string;
  status: "visible" | "deleted";
  createdAt: string;
  updatedAt: string;
  userId: number;
  username: string;
  avatarUrl: string | null;
  canDelete: boolean;
}

export interface FavoriteVideo extends Video {
  favoritedAt: string;
}

export interface AdminComment {
  id: number;
  content: string;
  status: "visible" | "deleted";
  createdAt: string;
  username: string;
  videoId: number;
  videoTitle: string;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiFailure {
  success: false;
  message: string;
  code?: string;
}

export interface FeedResponse {
  items: Video[];
  nextCursor: FeedCursor | null;
  hasMore: boolean;
}

