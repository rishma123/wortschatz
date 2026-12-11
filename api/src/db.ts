import mongoose from "mongoose";

export async function connectDb(uri: string) {
  mongoose.connection.on("connected", () => console.log("MongoDB connected"));
  mongoose.connection.on("error", (err) => console.error("MongoDB error", err));
  await mongoose.connect(uri, { dbName: "wortschatz" });
}