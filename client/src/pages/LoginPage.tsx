import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api/modules";
import { PhoneShell } from "../components/PhoneShell";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const pushToast = useUiStore((state) => state.pushToast);
  const [form, setForm] = useState({
    emailOrUsername: "",
    password: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await authApi.login(form);
      setSession(result.token, result.user);
      const next = (location.state as { from?: string } | null)?.from;
      navigate(next ?? "/");
    } catch {
      pushToast("登录失败，请检查账号和密码", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PhoneShell>
      <section className="auth-screen">
        <div className="auth-card">
          <span className="stage-copy__eyebrow">欢迎回来</span>
          <h2>继续刷视频</h2>
          <p>使用用户名或邮箱登录，保留点赞、评论和收藏。</p>
          <form className="auth-form" onSubmit={submit}>
            <input
              className="auth-input"
              placeholder="用户名或邮箱"
              value={form.emailOrUsername}
              onChange={(event) =>
                setForm((state) => ({ ...state, emailOrUsername: event.target.value }))
              }
            />
            <input
              className="auth-input"
              type="password"
              placeholder="密码"
              value={form.password}
              onChange={(event) =>
                setForm((state) => ({ ...state, password: event.target.value }))
              }
            />
            <button className="primary-button primary-button--full" disabled={submitting}>
              {submitting ? "登录中..." : "登录"}
            </button>
          </form>
          <div className="auth-links">
            <span>还没有账号？</span>
            <Link to="/register">立即注册</Link>
          </div>
        </div>
      </section>
    </PhoneShell>
  );
};
