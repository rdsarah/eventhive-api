import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/database.js";

const startServer = async (): Promise<void> => {
  try {
    await pool.query("SELECT 1");

    console.log("Database connection established");

    app.listen(env.PORT, () => {
      console.log(`EventHive API running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    await pool.end();
    process.exit(1);
  }
};

void startServer();