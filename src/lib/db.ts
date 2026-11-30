import { MongoClient, type Db } from "mongodb";

const globalMongo = globalThis as typeof globalThis & { mongoPromise?: Promise<MongoClient> };
export async function getClient() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required. Copy .env.example to .env.local and configure MongoDB Atlas.");
  const clientPromise = globalMongo.mongoPromise ?? new MongoClient(process.env.MONGODB_URI).connect();
  if (process.env.NODE_ENV !== "production") globalMongo.mongoPromise = clientPromise;
  return clientPromise;
}

export async function getDb(): Promise<Db> {
  return (await getClient()).db(process.env.MONGODB_DB || "safety_supply_demo");
}
