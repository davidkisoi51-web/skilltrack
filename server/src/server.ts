import { app, PORT } from "./app.js";
import { initializeDatabase, pool } from "./services/goal.service.js";

await initializeDatabase();

const server = app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

const shutdown = () => {
  server.close((serverError) => {
    if (serverError) {
      console.error("Failed to close HTTP server cleanly:", serverError);
      process.exitCode = 1;
    }
    void pool.end().catch((databaseError) => {
      console.error("Failed to close PostgreSQL pool:", databaseError);
      process.exitCode = 1;
    });
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);