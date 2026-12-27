import "dotenv/config";
import { db, client } from "./config/mongoClient.js";

try {
  await client.connect();

  const users = await db.collection("users").find(
    {
      email: {
        $in: [
          "test@caterpro.local",
          "manager.test@caterpro.local",
          "manager2.test@caterpro.local"
        ]
      }
    },
    {
      projection: { email: 1, role: 1 }
    }
  ).toArray();

  console.log(users);
} finally {
  await client.close();
}