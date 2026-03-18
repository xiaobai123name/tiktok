import { Link } from "react-router-dom";
import { BottomNav } from "../components/BottomNav";
import { PhoneShell } from "../components/PhoneShell";
import { useAuthStore } from "../store/authStore";

export const ProfilePage = () => {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  if (!user) {
    return <div className="screen-state">用户信息不可用</div>;
  }

  return (
    <PhoneShell overlay={<BottomNav />}>
      <section className="panel-screen">
        <div className="profile-head">
          <div className="profile-head__avatar">
            {(user.username[0] ?? "U").toUpperCase()}
          </div>
          <h2>{user.username}</h2>
          <p>{user.email}</p>
        </div>

        <div className="stats-grid">
          <div className="stats-card">
            <strong>{user.favoriteCount ?? 0}</strong>
            <span>收藏</span>
          </div>
          <div className="stats-card">
            <strong>{user.commentCount ?? 0}</strong>
            <span>评论</span>
          </div>
        </div>

        {user.role === "admin" ? (
          <div className="profile-actions">
            <Link className="secondary-button" to="/admin/videos">
              进入后台
            </Link>
            <Link className="secondary-button" to="/admin/comments">
              管理评论
            </Link>
          </div>
        ) : null}

        <button type="button" className="primary-button primary-button--full" onClick={clearSession}>
          退出登录
        </button>
      </section>
    </PhoneShell>
  );
};
