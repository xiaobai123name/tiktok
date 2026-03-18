import { useEffect, useRef, useState } from "react";
import type { Video } from "../../types";
import { formatCompactNumber } from "../../lib/format";

interface FeedVideoCardProps {
  video: Video;
  active: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onLike: (video: Video) => void;
  onFavorite: (video: Video) => void;
  onOpenComments: (video: Video) => void;
}

export const FeedVideoCard = ({
  video,
  active,
  muted,
  onToggleMute,
  onLike,
  onFavorite,
  onOpenComments
}: FeedVideoCardProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    element.muted = muted;

    if (active && !paused) {
      element.play().catch(() => {
        setPaused(true);
      });
      return;
    }

    element.pause();
  }, [active, paused, muted]);

  useEffect(() => {
    if (!active) {
      setPaused(false);
    }
  }, [active]);

  const togglePlay = (): void => {
    const element = videoRef.current;
    if (!element) {
      return;
    }

    if (element.paused) {
      element.play().catch(() => {
        setPaused(true);
      });
      setPaused(false);
      return;
    }

    element.pause();
    setPaused(true);
  };

  return (
    <article className="feed-card">
      <video
        ref={videoRef}
        className="feed-card__video"
        src={video.videoUrl}
        poster={video.coverUrl}
        preload={active ? "auto" : "metadata"}
        playsInline
        loop
        onClick={togglePlay}
        onError={() => setError(true)}
      />
      <div className="feed-card__scrim" />

      <div className="feed-card__topbar">
        <div className="feed-tab">推荐</div>
        <button type="button" className="ghost-chip" onClick={onToggleMute}>
          {muted ? "开启声音" : "静音"}
        </button>
      </div>

      <div className="feed-card__side">
        <div className="avatar-pill">
          {(video.authorName[0] ?? "U").toUpperCase()}
        </div>
        <button type="button" className="action-pill" onClick={() => onLike(video)}>
          <span className={video.liked ? "action-pill__icon action-pill__icon--hot" : "action-pill__icon"}>
            ❤
          </span>
          <span>{formatCompactNumber(video.likeCount)}</span>
        </button>
        <button
          type="button"
          className="action-pill"
          onClick={() => onOpenComments(video)}
        >
          <span className="action-pill__icon">◔</span>
          <span>{formatCompactNumber(video.commentCount)}</span>
        </button>
        <button type="button" className="action-pill" onClick={() => onFavorite(video)}>
          <span
            className={
              video.favorited
                ? "action-pill__icon action-pill__icon--accent"
                : "action-pill__icon"
            }
          >
            ★
          </span>
          <span>{formatCompactNumber(video.favoriteCount)}</span>
        </button>
      </div>

      <div className="feed-card__meta">
        <div className="feed-card__author">@{video.authorName}</div>
        <h2>{video.title}</h2>
        <p>{video.description}</p>
        <div className="tag-row">
          {video.tags.map((tag) => (
            <span key={tag}>#{tag}</span>
          ))}
        </div>
      </div>

      {paused && active ? <div className="video-indicator">已暂停</div> : null}
      {error ? <div className="video-indicator video-indicator--error">视频加载失败</div> : null}
    </article>
  );
};
