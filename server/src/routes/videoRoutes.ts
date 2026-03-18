import { Router } from "express";
import {
  createAdminVideoController,
  deleteAdminVideoController,
  getVideoController,
  listAdminVideosController,
  listFavoritesController,
  listVideosController,
  patchAdminVideoStatusController,
  toggleFavoriteController,
  toggleLikeController,
  updateAdminVideoController
} from "../controllers/videoController.js";
import { optionalAuth, requireAdmin, requireAuth } from "../middlewares/auth.js";
import { uploadMedia } from "../middlewares/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const videoRouter = Router();
export const adminVideoRouter = Router();
export const meRouter = Router();

videoRouter.get("/", optionalAuth, asyncHandler(listVideosController));
videoRouter.get("/:id", optionalAuth, asyncHandler(getVideoController));
videoRouter.post("/:id/like", requireAuth, asyncHandler(toggleLikeController));
videoRouter.post("/:id/favorite", requireAuth, asyncHandler(toggleFavoriteController));

meRouter.get("/favorites", requireAuth, asyncHandler(listFavoritesController));

adminVideoRouter.use(requireAuth, requireAdmin);
adminVideoRouter.get("/", asyncHandler(listAdminVideosController));
adminVideoRouter.post("/", uploadMedia, asyncHandler(createAdminVideoController));
adminVideoRouter.put("/:id", uploadMedia, asyncHandler(updateAdminVideoController));
adminVideoRouter.patch("/:id/status", asyncHandler(patchAdminVideoStatusController));
adminVideoRouter.delete("/:id", asyncHandler(deleteAdminVideoController));

