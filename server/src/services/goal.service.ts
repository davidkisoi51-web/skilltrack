export interface Goal {
  id: number;
  name: string;
  category: string;
  targetDate: string | null;
  completed: boolean;
  createdAt: string;
}

export type NewGoal = Omit<Goal, "id" | "createdAt">;

const goals: Goal[] = [
  {
    id: 1,
    name: "Learning Python",
    category: "Programming",
    targetDate: null,
    completed: false,
    createdAt: new Date().toISOString(),
  },
];
let nextId = 2;

export const getAllGoals = (): Goal[] => goals.map((goal) => ({ ...goal }));

export const addGoal = (goalData: NewGoal): Goal => {
  const newGoal: Goal = {
    ...goalData,
    id: nextId++,
    createdAt: new Date().toISOString(),
  };
  goals.push(newGoal);
  return { ...newGoal };
};

export const getGoalById = (id: number): Goal | undefined => {
  const goal = goals.find((item) => item.id === id);
  return goal ? { ...goal } : undefined;
};

export const updateGoalById = (
  id: number,
  goalData: Partial<NewGoal>,
): Goal | undefined => {
  const goal = goals.find((item) => item.id === id);
  if (!goal) {
    return undefined;
  }

  Object.assign(goal, goalData);
  return { ...goal };
};

export const deleteGoalById = (id: number): Goal | undefined => {
  const index = goals.findIndex((goal) => goal.id === id);
  if (index === -1) {
    return undefined;
  }

  const [deleted] = goals.splice(index, 1);
  return { ...deleted };
};
