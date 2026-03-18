import { apiClient } from "./client";
import type {
  AdminComment,
  FavoriteVideo,
  FeedResponse,
  User,
  Video,
  Comment
} from "../types";

const apiBase = apiClient.defaults.baseURL ?? "http://localhost:4000/api";
const mediaOrigin = new URL(apiBase, window.location.origin).origin;

const resolveMediaUrl = (value: string | null | undefined): string => {
  if (!value) {
    return "";
  }

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:")
  ) {
    return value;
  }

  return `${mediaOrigin}${value}`;
};

const normalizeVideo = <T extends Video>(video: T): T => ({
  ...video,
  videoUrl: resolveMediaUrl(video.videoUrl),
  coverUrl: resolveMediaUrl(video.coverUrl),
  authorAvatarUrl: video.authorAvatarUrl ? resolveMediaUrl(video.authorAvatarUrl) : null
});

export const authApi = {
  register: async (payload: {
    username: string;
    email: string;
    password: string;
  }) => {
    const response = await apiClient.post<{ data: { user: User; token: string } }>(
      "/auth/register",
      payload
    );
    return response.data.data;
  },
  login: async (payload: { emailOrUsername: string; password: string }) => {
    const response = await apiClient.post<{ data: { user: User; token: string } }>(
      "/auth/login",
      payload
    );
    return response.data.data;
  },
  me: async () => {
    const response = await apiClient.get<{ data: User }>("/auth/me");
    return response.data.data;
  }
};

export const videosApi = {
  list: async (params?: {
    cursorPublishedAt?: string;
    cursorId?: number;
    limit?: number;
  }) => {
    const response = await apiClient.get<{ data: FeedResponse }>("/videos", { params });
    return {
      ...response.data.data,
      items: response.data.data.items.map(normalizeVideo)
    };
  },
  getById: async (id: number) => {
    const response = await apiClient.get<{ data: Video }>(`/videos/${id}`);
    return normalizeVideo(response.data.data);
  },
  toggleLike: async (id: number) => {
    const response = await apiClient.post<{ data: { liked: boolean; likeCount: number } }>(
      `/videos/${id}/like`
    );
    return response.data.data;
  },
  toggleFavorite: async (id: number) => {
    const response = await apiClient.post<{
      data: { favorited: boolean; favoriteCount: number };
    }>(`/videos/${id}/favorite`);
    return response.data.data;
  },
  favorites: async () => {
    const response = await apiClient.get<{ data: FavoriteVideo[] }>("/me/favorites");
    return response.data.data.map(normalizeVideo);
  }
};

export const commentsApi = {
  list: async (videoId: number) => {
    const response = await apiClient.get<{ data: Comment[] }>(`/videos/${videoId}/comments`);
    return response.data.data;
  },
  create: async (videoId: number, content: string) => {
    const response = await apiClient.post<{ data: Comment }>(
      `/videos/${videoId}/comments`,
      { content }
    );
    return response.data.data;
  },
  remove: async (commentId: number) => {
    await apiClient.delete(`/comments/${commentId}`);
  }
};

export const adminApi = {
  videos: async (params?: { search?: string; status?: string }) => {
    const response = await apiClient.get<{ data: Video[] }>("/admin/videos", { params });
    return response.data.data.map(normalizeVideo);
  },
  createVideo: async (payload: FormData) => {
    const response = await apiClient.post<{ data: { id: number } }>("/admin/videos", payload);
    return response.data.data;
  },
  updateVideo: async (id: number, payload: FormData) => {
    const response = await apiClient.put<{ data: { id: number } }>(
      `/admin/videos/${id}`,
      payload
    );
    return response.data.data;
  },
  patchVideoStatus: async (id: number, status: string) => {
    await apiClient.patch(`/admin/videos/${id}/status`, { status });
  },
  deleteVideo: async (id: number) => {
    await apiClient.delete(`/admin/videos/${id}`);
  },
  comments: async () => {
    const response = await apiClient.get<{ data: AdminComment[] }>("/admin/comments");
    return response.data.data;
  },
  deleteComment: async (id: number) => {
    await apiClient.delete(`/admin/comments/${id}`);
  }
};
