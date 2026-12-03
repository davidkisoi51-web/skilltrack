import type { Request, Response } from "express";
import {
  addGoal,
  deleteGoalById,
  getAllGoals,
  getGoalById,
  updateGoalById,
} from "../services/goal.service.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isValidDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const validateGoalData = (
  data: Record<string, unknown>,
  partial = false,
): { name?: string; category?: string; targetDate?: string | null; completed?: boolean } | string => {
  const allowedFields = ["name", "category", "targetDate", "completed"];
  if (Object.keys(data).some((key) => !allowedFields.includes(key))) {
    return "Only name, category, targetDate, and completed are supported.";
  }

  const result: {
    name?: string;
    category?: string;
    targetDate?: string | null;
    completed?: boolean;
  } = {};

  if (!partial || "name" in data) {
    if (typeof data.name !== "string" || data.name.trim().length === 0) {
      return "The `name` property is required and must be a non-empty string.";
    }
    if (data.name.trim().length > 120) {
      return "The `name` property must be 120 characters or fewer.";
    }
    result.name = data.name.trim();
  }

  if (!partial || "category" in data) {
    if (data.category !== undefined && typeof data.category !== "string") {
      return "The `category` property must be a string.";
    }
    const category = typeof data.category === "string" ? data.category.trim() : "Personal growth";
    if (category.length > 40) {
      return "The `category` property must be 40 characters or fewer.";
    }
    result.category = category || "Personal growth";
  }

  if (!partial || "targetDate" in data) {
    if (data.targetDate !== undefined && data.targetDate !== null) {
      if (typeof data.targetDate !== "string" || !isValidDate(data.targetDate)) {
        return "The `targetDate` property must be a valid date in YYYY-MM-DD format.";
      }
      result.targetDate = data.targetDate;
    } else {
      result.targetDate = null;
    }
  }

  if ("completed" in data) {
    if (typeof data.completed !== "boolean") {
      return "The `completed` property must be a boolean.";
    }
    result.completed = data.completed;
  } else if (!partial) {
    result.completed = false;
  }

  return result;
};

const parseId = (value: unknown): number | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
};

export const getGoals = async (_req: Request, res: Response) => {
  const goals = await getAllGoals();
  return res.json({ goals });
};

export const createGoal = async (req: Request, res: Response) => {
  if (!isRecord(req.body)) {
    return res.status(400).json({ message: "Request body must be a JSON object." });
  }

  const goalData = validateGoalData(req.body);
  if (typeof goalData === "string") {
    return res.status(400).json({ message: goalData });
  }

  const goal = await addGoal({
    name: goalData.name!,
    category: goalData.category!,
    targetDate: goalData.targetDate!,
    completed: goalData.completed!,
  });
  return res.status(201).json({ message: "Goal created successfully.", goal });
};

export const getGoal = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === undefined) {
    return res.status(400).json({ message: "Goal id must be a positive integer." });
  }

  const goal = await getGoalById(id);
  if (!goal) {
    return res.status(404).json({ message: "Goal not found." });
  }

  return res.json({ goal });
};

export const updateGoal = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === undefined) {
    return res.status(400).json({ message: "Goal id must be a positive integer." });
  }
  if (!isRecord(req.body) || Object.keys(req.body).length === 0) {
    return res.status(400).json({ message: "Request body must be a non-empty JSON object." });
  }

  const goalData = validateGoalData(req.body, true);
  if (typeof goalData === "string") {
    return res.status(400).json({ message: goalData });
  }

  const goal = await updateGoalById(id, goalData);
  if (!goal) {
    return res.status(404).json({ message: "Goal not found." });
  }

  return res.json({ message: "Goal updated successfully.", goal });
};

export const deleteGoal = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (id === undefined) {
    return res.status(400).json({ message: "Goal id must be a positive integer." });
  }

  const goal = await deleteGoalById(id);
  if (!goal) {
    return res.status(404).json({ message: "Goal not found." });
  }

  return res.json({ message: "Goal deleted successfully.", goal });
};
