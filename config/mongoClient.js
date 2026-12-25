
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);

const db = client.db();

export const connectAuthDB = async () => {
  try {
    await client.connect();
    await db.command({ ping: 1 });

    console.log("Better Auth MongoDB connected successfully!");
    console.log(`Auth database: ${db.databaseName}`);
  } catch (error) {
    console.error("Better Auth MongoDB connection failed:", error.message);
    throw error;
  }
};

export { client, db };
