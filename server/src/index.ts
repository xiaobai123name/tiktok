import cors from "cors";
import express from "express";
import path from "node:path";
import { pingDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";
import { apiRouter } from "./routes/index.js";
import { ensureDir } from "./utils/file.js";

const bootstrap = async (): Promise<void> => {
  await Promise.all([
    ensureDir(path.resolve(process.cwd(), env.uploadRoot, "videos")),
    ensureDir(path.resolve(process.cwd(), env.uploadRoot, "covers"))
  ]);

  const app = express();
  app.use(
    cors({
      origin: env.clientOrigin
    })
  );
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use("/uploads", express.static(path.resolve(process.cwd(), env.uploadRoot)));
  app.use("/api", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  await pingDatabase();

  app.listen(env.port, () => {
    console.log(`Server running at http://localhost:${env.port}`);
  });
};

bootstrap().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
