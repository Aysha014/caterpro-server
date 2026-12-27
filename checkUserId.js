
import "dotenv/config";
import { db, client } from "./config/mongoClient.js";

try {
  await client.connect();

  const user = await db.collection("users").findOne(
    {},
    {
      projection: {
        _id: 1,
        id: 1,
      },
    }
  );

  console.log("User document ID:", user?._id);
  console.log(
    "MongoDB ID type:",
    user?._id?._bsontype || typeof user?._id
  );
  console.log("Separate id field:", user?.id);
} catch (error) {
  console.error("Diagnostic error:", error.message);
} finally {
  await client.close();
}
