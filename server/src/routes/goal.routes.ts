import express from "express";
import {
  createGoal,
  deleteGoal,
  getGoal,
  getGoals,
  updateGoal,
} from "../controllers/goal.controller.js";

const router = express.Router();

router.get("/", getGoals);
router.post("/", createGoal);
router.get("/:id", getGoal);
router.patch("/:id", updateGoal);
router.delete("/:id", deleteGoal);

export default router;