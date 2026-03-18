import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../api/modules";
import { formatRelative } from "../lib/format";
import { useUiStore } from "../store/uiStore";
import type { AdminComment } from "../types";

export const AdminCommentsPage = () => {
  const pushToast = useUiStore((state) => state.pushToast);
  const [items, setItems] = useState<AdminComment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .comments()
      .then(setItems)
      .catch(() => pushToast("评论列表加载失败", "error"))
      .finally(() => setLoading(false));
  }, [pushToast]);

  const handleDelete = async (id: number): Promise<void> => {
    try {
      await adminApi.deleteComment(id);
      setItems((state) => state.filter((item) => item.id !== id));
    } catch {
      pushToast("删除评论失败", "error");
    }
  };

  return (
    <main className="admin-shell">
      <header className="admin-shell__header">
        <div>
          <span className="stage-copy__eyebrow">Moderation</span>
          <h1>评论管理</h1>
        </div>
        <Link className="secondary-button" to="/admin/videos">
          返回视频列表
        </Link>
      </header>

      {loading ? <div className="screen-state">评论加载中...</div> : null}

      <div className="comment-table">
        {items.map((item) => (
          <article key={item.id} className="comment-table__row">
            <div>
              <strong>{item.username}</strong>
              <p>{item.content}</p>
              <span>
                《{item.videoTitle}》 · {formatRelative(item.createdAt)}
              </span>
            </div>
            <button type="button" className="text-button" onClick={() => handleDelete(item.id)}>
              删除
            </button>
          </article>
        ))}
      </div>
    </main>
  );
};
