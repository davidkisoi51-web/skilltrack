import express from 'express';
import { fileURLToPath } from "node:url";
import goalRoutes from './routes/goal.routes.js';
import { pool } from "./services/goal.service.js";

export const app = express();
app.set("json spaces", 2);
export const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "32kb" }));
app.use("/api/goals", goalRoutes);
app.get("/api/health", async (_req, res) => {
  await pool.query("SELECT 1");
  return res.json({ status: "ok" });
});
app.use(express.static(fileURLToPath(new URL("../../public", import.meta.url))));
