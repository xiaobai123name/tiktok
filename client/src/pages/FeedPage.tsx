import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { videosApi } from "../api/modules";
import { BottomNav } from "../components/BottomNav";
import { PhoneShell } from "../components/PhoneShell";
import { CommentsDrawer } from "../features/comments/CommentsDrawer";
import { FeedVideoCard } from "../features/feed/FeedVideoCard";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";
import type { FeedCursor, Video } from "../types";

export const FeedPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const pushToast = useUiStore((state) => state.pushToast);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const [videos, setVideos] = useState<Video[]>([]);
  const [cursor, setCursor] = useState<FeedCursor | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [focusVideoId, setFocusVideoId] = useState<number | null>(null);
  const [muted, setMuted] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);

  const videoIdFromQuery = useMemo(() => {
    const value = searchParams.get("videoId");
    return value ? Number(value) : null;
  }, [searchParams]);

  const mergeVideos = useCallback((incoming: Video[]) => {
    setVideos((current) => {
      const map = new Map<number, Video>();
      current.forEach((item) => map.set(item.id, item));
      incoming.forEach((item) => map.set(item.id, item));
      return Array.from(map.values()).sort((a, b) => b.id - a.id);
    });
  }, []);

  const loadVideos = useCallback(
    async (initial = false): Promise<void> => {
      if (loadingRef.current || (!initial && !hasMore)) {
        return;
      }

      loadingRef.current = true;
      if (initial) {
        setLoading(true);
      }

      try {
        const response = await videosApi.list({
          cursorPublishedAt: initial ? undefined : cursor?.publishedAt,
          cursorId: initial ? undefined : cursor?.id,
          limit: 5
        });

        setVideos((current) => {
          if (initial) {
            // Keep any query-targeted video injected earlier by getById.
            const map = new Map<number, Video>();
            response.items.forEach((item) => map.set(item.id, item));
            current.forEach((item) => {
              if (!map.has(item.id)) {
                map.set(item.id, item);
              }
            });
            return Array.from(map.values());
          }

          const map = new Map<number, Video>();
          current.forEach((item) => map.set(item.id, item));
          response.items.forEach((item) => map.set(item.id, item));
          return Array.from(map.values());
        });
        setCursor(response.nextCursor);
        setHasMore(response.hasMore);
      } catch {
        pushToast("视频流加载失败", "error");
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [cursor?.id, cursor?.publishedAt, hasMore, pushToast]
  );

  useEffect(() => {
    loadVideos(true).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!videoIdFromQuery || Number.isNaN(videoIdFromQuery)) {
      return;
    }

    videosApi
      .getById(videoIdFromQuery)
      .then((video) => {
        mergeVideos([video]);
        setFocusVideoId(video.id);
        setSearchParams((params) => {
          params.delete("videoId");
          return params;
        });
      })
      .catch(() => undefined);
  }, [videoIdFromQuery, mergeVideos, setSearchParams]);

  useEffect(() => {
    if (!focusVideoId || loading) {
      return;
    }

    const targetIndex = videos.findIndex((item) => item.id === focusVideoId);
    if (targetIndex < 0) {
      return;
    }

    const container = containerRef.current;
    if (container) {
      const height = container.clientHeight || window.innerHeight;
      container.scrollTop = targetIndex * height;
    }
    setActiveIndex(targetIndex);
    setFocusVideoId(null);
  }, [focusVideoId, loading, videos]);

  const handleScroll = (): void => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const height = container.clientHeight || window.innerHeight;
    const nextIndex = Math.round(container.scrollTop / height);
    setActiveIndex(Math.max(0, Math.min(nextIndex, videos.length - 1)));

    if (nextIndex >= videos.length - 2) {
      loadVideos(false).catch(() => undefined);
    }
  };

  const mutateVideo = (videoId: number, updater: (video: Video) => Video): void => {
    setVideos((current) =>
      current.map((item) => (item.id === videoId ? updater(item) : item))
    );
  };

  const handleLike = async (video: Video): Promise<void> => {
    if (!user) {
      navigate("/login");
      return;
    }

    mutateVideo(video.id, (item) => ({
      ...item,
      liked: !item.liked,
      likeCount: Math.max(0, item.likeCount + (item.liked ? -1 : 1))
    }));

    try {
      const result = await videosApi.toggleLike(video.id);
      mutateVideo(video.id, (item) => ({
        ...item,
        liked: result.liked,
        likeCount: result.likeCount
      }));
    } catch {
      mutateVideo(video.id, () => video);
      pushToast("点赞失败", "error");
    }
  };

  const handleFavorite = async (video: Video): Promise<void> => {
    if (!user) {
      navigate("/login");
      return;
    }

    mutateVideo(video.id, (item) => ({
      ...item,
      favorited: !item.favorited,
      favoriteCount: Math.max(0, item.favoriteCount + (item.favorited ? -1 : 1))
    }));

    try {
      const result = await videosApi.toggleFavorite(video.id);
      mutateVideo(video.id, (item) => ({
        ...item,
        favorited: result.favorited,
        favoriteCount: result.favoriteCount
      }));
    } catch {
      mutateVideo(video.id, () => video);
      pushToast("收藏失败", "error");
    }
  };

  const handleCommentCountChange = (videoId: number, delta: number): void => {
    mutateVideo(videoId, (item) => ({
      ...item,
      commentCount: Math.max(0, item.commentCount + delta)
    }));
  };

  return (
    <PhoneShell
      overlay={
        <>
          <BottomNav />
          <CommentsDrawer
            open={Boolean(selectedVideo)}
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
            onCommentCountChange={handleCommentCountChange}
          />
        </>
      }
    >
      {loading && videos.length === 0 ? <div className="screen-state screen-state--dark">正在加载视频...</div> : null}
      {!loading && videos.length === 0 ? (
        <div className="screen-state screen-state--dark">暂无可播放视频，请先去后台上传内容</div>
      ) : null}

      <div className="feed-shell" ref={containerRef} onScroll={handleScroll}>
        {videos.map((video, index) => (
          <FeedVideoCard
            key={video.id}
            video={video}
            active={index === activeIndex}
            muted={muted}
            onToggleMute={() => setMuted((state) => !state)}
            onLike={handleLike}
            onFavorite={handleFavorite}
            onOpenComments={setSelectedVideo}
          />
        ))}
        {!loading && videos.length > 0 && !hasMore ? (
          <div className="feed-end">没有更多内容</div>
        ) : null}
      </div>
    </PhoneShell>
  );
};
