import mongoose from "mongoose";

export async function connectDatabase(mongoUri: string): Promise<void> {
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10_000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
