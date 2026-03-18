import bcrypt from "bcrypt";
import mysql from "mysql2/promise";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const run = async (): Promise<void> => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "tiktok_demo"
  });

  try {
    const adminUsername = process.env.ADMIN_USERNAME ?? "admin";
    const adminEmail = process.env.ADMIN_EMAIL ?? "admin@example.com";
    const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin123456";
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    await connection.execute(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES (?, ?, ?, 'admin')
       ON DUPLICATE KEY UPDATE
         email = VALUES(email),
         password_hash = VALUES(password_hash),
         role = 'admin'`,
      [adminUsername, adminEmail, passwordHash]
    );

    console.log(`Admin user seeded: ${adminUsername} / ${adminEmail}`);
  } finally {
    await connection.end();
  }
};

run().catch((error) => {
  console.error("Failed to seed database", error);
  process.exit(1);
});
