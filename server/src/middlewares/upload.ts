import multer from "multer";
import path from "node:path";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";
import { ensureDir } from "../utils/file.js";

const sanitizeName = (value: string): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const resolveUploadDir = (fieldname: string): string => {
  if (fieldname === "videoFile") {
    return path.resolve(process.cwd(), env.uploadRoot, "videos");
  }
  return path.resolve(process.cwd(), env.uploadRoot, "covers");
};

const storage = multer.diskStorage({
  destination: async (_req, file, callback) => {
    try {
      const destination = resolveUploadDir(file.fieldname);
      await ensureDir(destination);
      callback(null, destination);
    } catch (error) {
      callback(error as Error, "");
    }
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const basename = path.basename(file.originalname, extension);
    callback(null, `${Date.now()}-${sanitizeName(basename)}${extension}`);
  }
});

const acceptedVideoTypes = new Set(["video/mp4"]);
const acceptedCoverTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export const uploadMedia = multer({
  storage,
  limits: {
    fileSize: env.videoMaxSizeMb * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (file.fieldname === "videoFile") {
      if (!acceptedVideoTypes.has(file.mimetype)) {
        callback(new AppError("仅支持上传 MP4 视频", 400, "INVALID_VIDEO_TYPE"));
        return;
      }
      callback(null, true);
      return;
    }

    if (!acceptedCoverTypes.has(file.mimetype)) {
      callback(new AppError("封面仅支持 JPG、PNG、WEBP", 400, "INVALID_COVER_TYPE"));
      return;
    }

    callback(null, true);
  }
}).fields([
  { name: "videoFile", maxCount: 1 },
  { name: "coverFile", maxCount: 1 }
]);
