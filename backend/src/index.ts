import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { analyzeRouter } from "./routes/analyze";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", analyzeRouter);

app.listen(PORT, () => {
  console.log(`StalkShip backend running on port ${PORT}`);
});
