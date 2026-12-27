import "dotenv/config";
import { db, client } from "./config/mongoClient.js";

const roleAssignments = [
  { email: "admin@caterpro.local", role: "admin" },
  { email: "manager@caterpro.local", role: "manager" },
];

try {
  await client.connect();

  for (const account of roleAssignments) {
    const result = await db.collection("users").updateOne(
      { email: account.email },
      { $set: { role: account.role } }
    );

    if (result.matchedCount !== 1) {
      throw new Error(`Account not found: ${account.email}`);
    }

    console.log(`Assigned ${account.role} role to ${account.email}`);
  }

  const users = await db.collection("users").find(
    { email: { $in: roleAssignments.map(account => account.email) } },
    { projection: { email: 1, role: 1 } }
  ).toArray();

  console.log("Verified accounts:", users);
} finally {
  await client.close();
}