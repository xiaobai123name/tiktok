import { Router } from "express";
import { authRouter } from "./authRoutes.js";
import {
  adminCommentRouter,
  commentRouter,
  standaloneCommentRouter
} from "./commentRoutes.js";
import { adminVideoRouter, meRouter, videoRouter } from "./videoRoutes.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: {
      ok: true,
      timestamp: new Date().toISOString()
    }
  });
});

apiRouter.use("/auth", authRouter);
apiRouter.use("/videos", videoRouter);
apiRouter.use("/videos", commentRouter);
apiRouter.use("/comments", standaloneCommentRouter);
apiRouter.use("/me", meRouter);
apiRouter.use("/admin/videos", adminVideoRouter);
apiRouter.use("/admin/comments", adminCommentRouter);

