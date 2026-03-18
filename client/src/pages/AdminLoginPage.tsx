import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api/modules";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";

export const AdminLoginPage = () => {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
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
      if (result.user.role !== "admin") {
        clearSession();
        pushToast("当前账号不是管理员", "error");
        return;
      }
      setSession(result.token, result.user);
      navigate("/admin/videos");
    } catch {
      pushToast("后台登录失败", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-auth">
      <form className="admin-auth__card" onSubmit={submit}>
        <span className="stage-copy__eyebrow">Admin</span>
        <h1>后台登录</h1>
        <p>用于上传视频、维护上下架和清理评论。</p>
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
        <button className="primary-button" disabled={submitting}>
          {submitting ? "登录中..." : "进入后台"}
        </button>
        <Link className="text-button" to="/">
          返回前台
        </Link>
      </form>
    </main>
  );
};
