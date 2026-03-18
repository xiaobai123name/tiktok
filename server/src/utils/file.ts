import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

export const splitTags = (tags: string): string[] =>
  tags
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 10);

export const ensureDir = async (target: string): Promise<void> => {
  await fs.mkdir(target, { recursive: true });
};

export const removeFileIfExists = async (
  publicPath: string | null | undefined
): Promise<void> => {
  if (!publicPath || !publicPath.startsWith("/uploads/")) {
    return;
  }

  const relativePath = publicPath.replace("/uploads/", "");
  const absolutePath = path.resolve(process.cwd(), env.uploadRoot, relativePath);

  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    const typed = error as NodeJS.ErrnoException;
    if (typed.code !== "ENOENT") {
      throw error;
    }
  }
};
