import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";
import { authExpiredEvent } from "./api/client";
import { AdminRoute, ProtectedRoute } from "./components/ProtectedRoute";
import { ToastViewport } from "./components/ToastViewport";
import { AdminCommentsPage } from "./pages/AdminCommentsPage";
import { AdminLoginPage } from "./pages/AdminLoginPage";
import { AdminVideoFormPage } from "./pages/AdminVideoFormPage";
import { AdminVideosPage } from "./pages/AdminVideosPage";
import { FavoritesPage } from "./pages/FavoritesPage";
import { FeedPage } from "./pages/FeedPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { useAuthStore } from "./store/authStore";

const App = () => {
  const hydrate = useAuthStore((state) => state.hydrate);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    hydrate().catch(() => undefined);
  }, [hydrate]);

  useEffect(() => {
    const listener = (): void => clearSession();
    window.addEventListener(authExpiredEvent, listener);
    return () => window.removeEventListener(authExpiredEvent, listener);
  }, [clearSession]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FeedPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin/videos" element={<AdminVideosPage />} />
          <Route path="/admin/videos/new" element={<AdminVideoFormPage />} />
          <Route path="/admin/videos/:id/edit" element={<AdminVideoFormPage />} />
          <Route path="/admin/comments" element={<AdminCommentsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastViewport />
    </BrowserRouter>
  );
};

export default App;
