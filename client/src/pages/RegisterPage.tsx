import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api/modules";
import { PhoneShell } from "../components/PhoneShell";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";

export const RegisterPage = () => {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const pushToast = useUiStore((state) => state.pushToast);
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: ""
  });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await authApi.register(form);
      setSession(result.token, result.user);
      navigate("/");
    } catch {
      pushToast("注册失败，请检查信息是否重复", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PhoneShell>
      <section className="auth-screen auth-screen--warm">
        <div className="auth-card">
          <span className="stage-copy__eyebrow">创建账号</span>
          <h2>加入 TikFlow</h2>
          <p>注册后可同步收藏、点赞和评论状态。</p>
          <form className="auth-form" onSubmit={submit}>
            <input
              className="auth-input"
              placeholder="用户名"
              value={form.username}
              onChange={(event) =>
                setForm((state) => ({ ...state, username: event.target.value }))
              }
            />
            <input
              className="auth-input"
              type="email"
              placeholder="邮箱"
              value={form.email}
              onChange={(event) =>
                setForm((state) => ({ ...state, email: event.target.value }))
              }
            />
            <input
              className="auth-input"
              type="password"
              placeholder="密码，至少 6 位"
              value={form.password}
              onChange={(event) =>
                setForm((state) => ({ ...state, password: event.target.value }))
              }
            />
            <button className="primary-button primary-button--full" disabled={submitting}>
              {submitting ? "注册中..." : "注册"}
            </button>
          </form>
          <div className="auth-links">
            <span>已经有账号？</span>
            <Link to="/login">去登录</Link>
          </div>
        </div>
      </section>
    </PhoneShell>
  );
};
