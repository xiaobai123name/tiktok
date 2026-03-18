import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { commentsApi } from "../../api/modules";
import { formatRelative } from "../../lib/format";
import { useAuthStore } from "../../store/authStore";
import { useUiStore } from "../../store/uiStore";
import type { Comment, Video } from "../../types";

interface CommentsDrawerProps {
  video: Video | null;
  open: boolean;
  onClose: () => void;
  onCommentCountChange: (videoId: number, delta: number) => void;
}

export const CommentsDrawer = ({
  video,
  open,
  onClose,
  onCommentCountChange
}: CommentsDrawerProps) => {
  const user = useAuthStore((state) => state.user);
  const pushToast = useUiStore((state) => state.pushToast);
  const navigate = useNavigate();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [content, setContent] = useState("");

  useEffect(() => {
    if (!open || !video) {
      return;
    }

    setLoading(true);
    commentsApi
      .list(video.id)
      .then(setComments)
      .catch(() => pushToast("评论加载失败", "error"))
      .finally(() => setLoading(false));
  }, [open, video, pushToast]);

  if (!open || !video) {
    return null;
  }

  const submitComment = async (): Promise<void> => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (!content.trim()) {
      pushToast("请输入评论内容", "error");
      return;
    }

    setSubmitting(true);
    try {
      const created = await commentsApi.create(video.id, content);
      setComments((state) => [created, ...state]);
      setContent("");
      onCommentCountChange(video.id, 1);
    } catch {
      pushToast("评论发送失败", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number): Promise<void> => {
    try {
      await commentsApi.remove(commentId);
      setComments((state) => state.filter((item) => item.id !== commentId));
      onCommentCountChange(video.id, -1);
    } catch {
      pushToast("删除失败", "error");
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="comments-drawer" onClick={(event) => event.stopPropagation()}>
        <div className="comments-drawer__header">
          <strong>{comments.length} 条评论</strong>
          <button type="button" className="icon-ghost" onClick={onClose}>
            关闭
          </button>
        </div>

        <div className="comments-drawer__body">
          {loading ? <div className="screen-state screen-state--dark">评论加载中...</div> : null}
          {!loading && comments.length === 0 ? (
            <div className="screen-state screen-state--dark">暂无评论，成为第一个评论者</div>
          ) : null}
          {comments.map((comment) => (
            <article key={comment.id} className="comment-item">
              <div>
                <div className="comment-item__meta">
                  <strong>{comment.username}</strong>
                  <span>{formatRelative(comment.createdAt)}</span>
                </div>
                <p>{comment.content}</p>
              </div>
              {comment.canDelete ? (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => handleDelete(comment.id)}
                >
                  删除
                </button>
              ) : null}
            </article>
          ))}
        </div>

        <div className="comments-drawer__composer">
          <input
            className="inline-input"
            placeholder={user ? "说点什么..." : "登录后参与评论"}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onFocus={() => {
              if (!user) {
                navigate("/login");
              }
            }}
          />
          <button type="button" className="primary-button" onClick={submitComment} disabled={submitting}>
            {submitting ? "发送中" : "发送"}
          </button>
        </div>
      </aside>
    </div>
  );
};
