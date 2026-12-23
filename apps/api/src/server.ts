import "dotenv/config";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";

const app = createApp();

async function start(): Promise<void> {
  try {
    await connectDatabase(env.MONGODB_URI);
    const server = app.listen(env.PORT, () => {
      console.log(`API listening on http://localhost:${env.PORT}`);
    });

    const shutdown = async (signal: string) => {
      console.log(`${signal} received; shutting down`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.once("SIGINT", () => void shutdown("SIGINT"));
    process.once("SIGTERM", () => void shutdown("SIGTERM"));
  } catch {
    console.error("Failed to start API: database connection unavailable");
    await disconnectDatabase();
    process.exitCode = 1;
  }
}

void start();
