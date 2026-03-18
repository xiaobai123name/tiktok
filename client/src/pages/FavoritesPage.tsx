import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { videosApi } from "../api/modules";
import { BottomNav } from "../components/BottomNav";
import { PhoneShell } from "../components/PhoneShell";
import { formatDuration, formatRelative } from "../lib/format";
import { useUiStore } from "../store/uiStore";
import type { FavoriteVideo } from "../types";

export const FavoritesPage = () => {
  const navigate = useNavigate();
  const pushToast = useUiStore((state) => state.pushToast);
  const [items, setItems] = useState<FavoriteVideo[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    videosApi
      .favorites()
      .then(setItems)
      .catch(() => pushToast("收藏列表加载失败", "error"))
      .finally(() => setLoading(false));
  }, [pushToast]);

  return (
    <PhoneShell overlay={<BottomNav />}>
      <section className="panel-screen">
        <header className="panel-screen__header">
          <span className="stage-copy__eyebrow">我的收藏</span>
          <h2>稍后继续刷</h2>
        </header>

        {loading ? <div className="screen-state">正在加载收藏...</div> : null}
        {!loading && items.length === 0 ? (
          <div className="screen-state">还没有收藏任何视频</div>
        ) : null}

        <div className="favorite-grid">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="favorite-card"
              onClick={() => navigate(`/?videoId=${item.id}`)}
            >
              <img src={item.coverUrl} alt={item.title} />
              <span className="favorite-card__badge">{formatDuration(item.duration)}</span>
              <div className="favorite-card__meta">
                <strong>{item.title}</strong>
                <span>{formatRelative(item.favoritedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </PhoneShell>
  );
};
