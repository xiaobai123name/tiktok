import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

type SeedUser = {
  username: string;
  email: string;
  password: string;
  role?: "user" | "admin";
};

type SeedVideo = {
  title: string;
  description: string;
  tags: string[];
  videoUrl: string;
  coverUrl: string;
  duration: number;
  sortWeight: number;
  daysAgo: number;
};

const seedUsers: SeedUser[] = [
  { username: "demo_ava", email: "demo_ava@example.com", password: "Demo123456" },
  { username: "demo_milo", email: "demo_milo@example.com", password: "Demo123456" },
  { username: "demo_luna", email: "demo_luna@example.com", password: "Demo123456" }
];

const seedVideos: SeedVideo[] = [
  {
    title: "夜色街头切镜",
    description: "测试视频 01，适合检查首页首屏、自动播放和滑动切换。",
    tags: ["city", "night", "style"],
    videoUrl: "/uploads/videos/sample-flower.mp4",
    coverUrl: "/uploads/covers/cover-neon-city.svg",
    duration: 6,
    sortWeight: 80,
    daysAgo: 0
  },
  {
    title: "慢动作咖啡出杯",
    description: "测试视频 02，适合验证封面、收藏和评论抽屉。",
    tags: ["coffee", "slowmo", "daily"],
    videoUrl: "/uploads/videos/sample-5s.mp4",
    coverUrl: "/uploads/covers/cover-coffee.svg",
    duration: 5,
    sortWeight: 72,
    daysAgo: 1
  },
  {
    title: "通勤穿搭速切",
    description: "测试视频 03，适合验证标签展示和右侧互动栏。",
    tags: ["fashion", "ootd", "commute"],
    videoUrl: "/uploads/videos/sample-10s.mp4",
    coverUrl: "/uploads/covers/cover-fashion.svg",
    duration: 10,
    sortWeight: 68,
    daysAgo: 2
  },
  {
    title: "清晨跑步 Vlog",
    description: "测试视频 04，适合观察重复进入首页后的播放状态恢复。",
    tags: ["vlog", "run", "morning"],
    videoUrl: "/uploads/videos/sample-flower.mp4",
    coverUrl: "/uploads/covers/cover-running.svg",
    duration: 6,
    sortWeight: 64,
    daysAgo: 3
  },
  {
    title: "霓虹舞步练习",
    description: "测试视频 05，适合检查到底状态和分页续页。",
    tags: ["dance", "neon", "practice"],
    videoUrl: "/uploads/videos/sample-5s.mp4",
    coverUrl: "/uploads/covers/cover-dance.svg",
    duration: 5,
    sortWeight: 60,
    daysAgo: 4
  }
];

const run = async (): Promise<void> => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "tiktok_demo"
  });

  try {
    const [adminRows] = await connection.query<mysql.RowDataPacket[]>(
      `SELECT id
       FROM users
       WHERE role = 'admin' OR username = ?
       ORDER BY id ASC
       LIMIT 1`,
      [process.env.ADMIN_USERNAME ?? "admin"]
    );
    const adminId = Number(adminRows[0]?.id);

    if (!adminId) {
      throw new Error("No admin user found. Run db:seed first.");
    }

    const demoUserIds: number[] = [];
    for (const user of seedUsers) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await connection.execute(
        `INSERT INTO users (username, email, password_hash, role)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = VALUES(role)`,
        [user.username, user.email, passwordHash, user.role ?? "user"]
      );

      const [rows] = await connection.query<mysql.RowDataPacket[]>(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [user.username]
      );
      demoUserIds.push(Number(rows[0].id));
    }

    const videoIds: number[] = [];
    for (const [index, video] of seedVideos.entries()) {
      const [existingRows] = await connection.query<mysql.RowDataPacket[]>(
        "SELECT id FROM videos WHERE title = ? LIMIT 1",
        [video.title]
      );

      let videoId = Number(existingRows[0]?.id);
      const publishedAt = new Date(Date.now() - video.daysAgo * 24 * 60 * 60 * 1000);

      if (!videoId) {
        const [insertResult] = await connection.execute<mysql.ResultSetHeader>(
          `INSERT INTO videos
           (title, description, video_url, cover_url, duration, status, sort_weight, created_by, published_at)
           VALUES (?, ?, ?, ?, ?, 'published', ?, ?, ?)`,
          [
            video.title,
            video.description,
            video.videoUrl,
            video.coverUrl,
            video.duration,
            video.sortWeight,
            adminId,
            publishedAt
          ]
        );
        videoId = insertResult.insertId;
      } else {
        await connection.execute(
          `UPDATE videos
           SET description = ?,
               video_url = ?,
               cover_url = ?,
               duration = ?,
               status = 'published',
               sort_weight = ?,
               created_by = ?,
               published_at = ?,
               updated_at = NOW()
           WHERE id = ?`,
          [
            video.description,
            video.videoUrl,
            video.coverUrl,
            video.duration,
            video.sortWeight,
            adminId,
            publishedAt,
            videoId
          ]
        );
      }

      await connection.execute("DELETE FROM video_tags WHERE video_id = ?", [videoId]);
      for (const tag of video.tags) {
        await connection.execute(
          "INSERT INTO video_tags (video_id, tag_name) VALUES (?, ?)",
          [videoId, tag]
        );
      }

      videoIds.push(videoId);

      const primaryUserId = demoUserIds[index % demoUserIds.length];
      const secondaryUserId = demoUserIds[(index + 1) % demoUserIds.length];

      await connection.execute(
        "INSERT IGNORE INTO likes (user_id, video_id) VALUES (?, ?), (?, ?)",
        [primaryUserId, videoId, secondaryUserId, videoId]
      );
      await connection.execute(
        "INSERT IGNORE INTO favorites (user_id, video_id) VALUES (?, ?)",
        [primaryUserId, videoId]
      );

      const sampleComment = `测试评论 ${index + 1}：这条内容用于验证评论面板和后台管理。`;
      const [commentRows] = await connection.query<mysql.RowDataPacket[]>(
        "SELECT id FROM comments WHERE user_id = ? AND video_id = ? AND content = ? LIMIT 1",
        [primaryUserId, videoId, sampleComment]
      );

      if (!commentRows[0]) {
        await connection.execute(
          `INSERT INTO comments (user_id, video_id, content, status)
           VALUES (?, ?, ?, 'visible')`,
          [primaryUserId, videoId, sampleComment]
        );
      }
    }

    console.log(`Seeded sample users: ${demoUserIds.length}`);
    console.log(`Seeded sample videos: ${videoIds.length}`);
    console.log("Demo user password: Demo123456");
  } finally {
    await connection.end();
  }
};

run().catch((error) => {
  console.error("Failed to seed sample content", error);
  process.exit(1);
});
