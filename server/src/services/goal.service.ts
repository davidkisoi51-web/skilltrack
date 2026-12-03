import { Pool } from "pg";
import type { QueryResultRow } from "pg";

export interface Goal {
  id: number;
  name: string;
  category: string;
  targetDate: string | null;
  completed: boolean;
  createdAt: string;
}

export type NewGoal = Omit<Goal, "id" | "createdAt">;

interface GoalRow extends QueryResultRow {
  id: number;
  name: string;
  category: string;
  targetDate: string | null;
  completed: boolean;
  createdAt: Date | string;
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set to connect to PostgreSQL.");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  connectionTimeoutMillis: 10_000,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error);
});

const goalFields = 'id, name, category, target_date::text AS "targetDate", completed, created_at AS "createdAt"';

const toGoal = (row: GoalRow): Goal => ({
  ...row,
  createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : new Date(row.createdAt).toISOString(),
});

export const initializeDatabase = async (): Promise<void> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TABLE IF NOT EXISTS goals (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        category VARCHAR(40) NOT NULL DEFAULT 'Personal growth',
        target_date DATE,
        completed BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const migration = await client.query(
      "INSERT INTO schema_migrations (version) VALUES (1) ON CONFLICT DO NOTHING RETURNING version",
    );
    if (migration.rowCount) {
      await client.query(
        "INSERT INTO goals (name, category) VALUES ('Learning Python', 'Programming')",
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Failed to roll back database initialization:", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
};

export const getAllGoals = async (): Promise<Goal[]> => {
  const { rows } = await pool.query<GoalRow>(`SELECT ${goalFields} FROM goals ORDER BY id ASC`);
  return rows.map(toGoal);
};

export const addGoal = async (goalData: NewGoal): Promise<Goal> => {
  const { rows } = await pool.query<GoalRow>(
    `INSERT INTO goals (name, category, target_date, completed)
     VALUES ($1, $2, $3, $4)
     RETURNING ${goalFields}`,
    [goalData.name, goalData.category, goalData.targetDate, goalData.completed],
  );
  return toGoal(rows[0]);
};

export const getGoalById = async (id: number): Promise<Goal | undefined> => {
  const { rows } = await pool.query<GoalRow>(
    `SELECT ${goalFields} FROM goals WHERE id = $1`,
    [id],
  );
  return rows[0] ? toGoal(rows[0]) : undefined;
};

export const updateGoalById = async (
  id: number,
  goalData: Partial<NewGoal>,
): Promise<Goal | undefined> => {
  const columns: Record<keyof NewGoal, string> = {
    name: "name",
    category: "category",
    targetDate: "target_date",
    completed: "completed",
  };
  const entries = (Object.keys(columns) as (keyof NewGoal)[])
    .filter((key) => key in goalData);

  if (entries.length === 0) {
    return getGoalById(id);
  }

  const values = entries.map((key) => goalData[key]);
  const assignments = entries.map((key, index) => `${columns[key]} = $${index + 1}`);
  const { rows } = await pool.query<GoalRow>(
    `UPDATE goals SET ${assignments.join(", ")}
     WHERE id = $${values.length + 1}
     RETURNING ${goalFields}`,
    [...values, id],
  );
  return rows[0] ? toGoal(rows[0]) : undefined;
};

export const deleteGoalById = async (id: number): Promise<Goal | undefined> => {
  const { rows } = await pool.query<GoalRow>(
    `DELETE FROM goals WHERE id = $1 RETURNING ${goalFields}`,
    [id],
  );
  return rows[0] ? toGoal(rows[0]) : undefined;
};
