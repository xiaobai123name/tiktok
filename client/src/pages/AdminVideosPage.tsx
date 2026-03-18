import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../api/modules";
import { formatDuration, formatRelative } from "../lib/format";
import { useUiStore } from "../store/uiStore";
import type { Video } from "../types";

export const AdminVideosPage = () => {
  const pushToast = useUiStore((state) => state.pushToast);
  const [items, setItems] = useState<Video[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await adminApi.videos({
        search: search || undefined,
        status
      });
      setItems(data);
    } catch {
      pushToast("视频列表加载失败", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  const handleStatus = async (video: Video, nextStatus: string): Promise<void> => {
    try {
      await adminApi.patchVideoStatus(video.id, nextStatus);
      await load();
    } catch {
      pushToast("状态更新失败", "error");
    }
  };

  const handleDelete = async (id: number): Promise<void> => {
    try {
      await adminApi.deleteVideo(id);
      setItems((state) => state.filter((item) => item.id !== id));
    } catch {
      pushToast("删除失败", "error");
    }
  };

  return (
    <main className="admin-shell">
      <header className="admin-shell__header">
        <div>
          <span className="stage-copy__eyebrow">Content Ops</span>
          <h1>视频管理</h1>
        </div>
        <div className="admin-shell__actions">
          <Link className="secondary-button" to="/admin/comments">
            评论管理
          </Link>
          <Link className="primary-button" to="/admin/videos/new">
            上传视频
          </Link>
        </div>
      </header>

      <section className="admin-toolbar">
        <input
          className="auth-input"
          placeholder="按标题搜索"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select className="auth-input" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">全部状态</option>
          <option value="published">已发布</option>
          <option value="draft">草稿</option>
          <option value="archived">已下架</option>
        </select>
        <button type="button" className="primary-button" onClick={() => load()}>
          筛选
        </button>
      </section>

      {loading ? <div className="screen-state">正在加载后台视频...</div> : null}

      <div className="admin-video-list">
        {items.map((video) => (
          <article key={video.id} className="admin-video-card">
            <img src={video.coverUrl} alt={video.title} />
            <div className="admin-video-card__content">
              <div className="admin-video-card__header">
                <div>
                  <h3>{video.title}</h3>
                  <p>{video.description || "无描述"}</p>
                </div>
                <span className={`status-pill status-pill--${video.status}`}>{video.status}</span>
              </div>
              <div className="admin-video-card__meta">
                <span>作者 @{video.authorName}</span>
                <span>时长 {formatDuration(video.duration)}</span>
                <span>发布时间 {video.publishedAt ? formatRelative(video.publishedAt) : "未发布"}</span>
              </div>
              <div className="admin-video-card__meta">
                <span>点赞 {video.likeCount}</span>
                <span>评论 {video.commentCount}</span>
                <span>收藏 {video.favoriteCount}</span>
              </div>
              <div className="admin-video-card__actions">
                <Link className="secondary-button" to={`/admin/videos/${video.id}/edit`}>
                  编辑
                </Link>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() =>
                    handleStatus(video, video.status === "published" ? "archived" : "published")
                  }
                >
                  {video.status === "published" ? "下架" : "发布"}
                </button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => handleDelete(video.id)}
                >
                  删除
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
};
