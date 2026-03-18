import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const run = async (): Promise<void> => {
  const dbName = process.env.DB_NAME ?? "tikflow_demo";

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    multipleStatements: true
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.changeUser({ database: dbName });

    const schema = await fs.readFile(
      path.resolve(process.cwd(), "sql", "schema.sql"),
      "utf8"
    );

    await connection.query(schema);
    console.log(`Database initialized: ${dbName}`);
  } finally {
    await connection.end();
  }
};

run().catch((error) => {
  console.error("Failed to initialize database", error);
  process.exit(1);
});
