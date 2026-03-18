import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { adminApi } from "../api/modules";
import { useUiStore } from "../store/uiStore";
import type { Video } from "../types";

const defaultForm = {
  title: "",
  description: "",
  tags: "",
  status: "draft",
  sortWeight: "0",
  duration: "0"
};

export const AdminVideoFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const pushToast = useUiStore((state) => state.pushToast);
  const isEdit = Boolean(id);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);

  useEffect(() => {
    if (!id) {
      return;
    }

    adminApi
      .videos()
      .then((data) => {
        setVideos(data);
        const current = data.find((item) => item.id === Number(id));
        if (!current) {
          pushToast("未找到要编辑的视频", "error");
          navigate("/admin/videos");
          return;
        }

        setForm({
          title: current.title,
          description: current.description,
          tags: current.tags.join(", "),
          status: current.status,
          sortWeight: String(current.sortWeight),
          duration: String(current.duration)
        });
      })
      .catch(() => pushToast("加载编辑数据失败", "error"))
      .finally(() => setLoading(false));
  }, [id, navigate, pushToast]);

  const currentVideo = useMemo(
    () => videos.find((item) => item.id === Number(id)),
    [id, videos]
  );

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);

    const payload = new FormData();
    payload.set("title", form.title);
    payload.set("description", form.description);
    payload.set("tags", form.tags);
    payload.set("status", form.status);
    payload.set("sortWeight", form.sortWeight);
    payload.set("duration", form.duration);
    if (videoFile) {
      payload.set("videoFile", videoFile);
    }
    if (coverFile) {
      payload.set("coverFile", coverFile);
    }

    try {
      if (isEdit && id) {
        await adminApi.updateVideo(Number(id), payload);
      } else {
        if (!videoFile || !coverFile) {
          pushToast("新建视频时必须上传视频和封面", "error");
          setSubmitting(false);
          return;
        }
        await adminApi.createVideo(payload);
      }
      navigate("/admin/videos");
    } catch {
      pushToast("保存失败，请检查表单和文件类型", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-shell">
      <header className="admin-shell__header">
        <div>
          <span className="stage-copy__eyebrow">Publishing</span>
          <h1>{isEdit ? "编辑视频" : "上传视频"}</h1>
        </div>
        <Link className="secondary-button" to="/admin/videos">
          返回列表
        </Link>
      </header>

      {loading ? <div className="screen-state">表单加载中...</div> : null}

      {!loading ? (
        <form className="admin-form" onSubmit={submit}>
          <label className="form-field">
            <span>标题</span>
            <input
              className="auth-input"
              value={form.title}
              onChange={(event) => setForm((state) => ({ ...state, title: event.target.value }))}
            />
          </label>
          <label className="form-field">
            <span>描述</span>
            <textarea
              className="auth-input auth-input--textarea"
              value={form.description}
              onChange={(event) =>
                setForm((state) => ({ ...state, description: event.target.value }))
              }
            />
          </label>
          <div className="form-grid">
            <label className="form-field">
              <span>标签</span>
              <input
                className="auth-input"
                placeholder="music, dance"
                value={form.tags}
                onChange={(event) =>
                  setForm((state) => ({ ...state, tags: event.target.value }))
                }
              />
            </label>
            <label className="form-field">
              <span>状态</span>
              <select
                className="auth-input"
                value={form.status}
                onChange={(event) =>
                  setForm((state) => ({ ...state, status: event.target.value }))
                }
              >
                <option value="draft">草稿</option>
                <option value="published">发布</option>
                <option value="archived">下架</option>
              </select>
            </label>
            <label className="form-field">
              <span>排序权重</span>
              <input
                className="auth-input"
                type="number"
                value={form.sortWeight}
                onChange={(event) =>
                  setForm((state) => ({ ...state, sortWeight: event.target.value }))
                }
              />
            </label>
            <label className="form-field">
              <span>时长（秒）</span>
              <input
                className="auth-input"
                type="number"
                value={form.duration}
                onChange={(event) =>
                  setForm((state) => ({ ...state, duration: event.target.value }))
                }
              />
            </label>
          </div>

          <div className="form-grid">
            <label className="form-field">
              <span>视频文件 MP4</span>
              <input
                className="auth-input"
                type="file"
                accept="video/mp4"
                onChange={(event) => setVideoFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <label className="form-field">
              <span>封面文件</span>
              <input
                className="auth-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {currentVideo ? (
            <div className="preview-card">
              <img src={currentVideo.coverUrl} alt={currentVideo.title} />
              <div>
                <strong>当前封面</strong>
                <p>{currentVideo.title}</p>
              </div>
            </div>
          ) : null}

          <button className="primary-button" disabled={submitting}>
            {submitting ? "保存中..." : isEdit ? "保存修改" : "创建视频"}
          </button>
        </form>
      ) : null}
    </main>
  );
};
