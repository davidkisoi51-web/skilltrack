const state = {
  goals: [],
  view: "all",
  category: "all",
  query: "",
  layout: "list",
};

const elements = {
  list: document.querySelector("#goal-list"),
  dialog: document.querySelector("#goal-dialog"),
  form: document.querySelector("#goal-form"),
  name: document.querySelector("#goal-name"),
  category: document.querySelector("#goal-category"),
  date: document.querySelector("#goal-date"),
  id: document.querySelector("#goal-id"),
  error: document.querySelector("#form-error"),
  search: document.querySelector("#search-input"),
  categoryFilter: document.querySelector("#category-filter"),
  canvas: document.querySelector("#progress-canvas"),
  toastRegion: document.querySelector("#toast-region"),
};

const request = async (path, options = {}) => {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request failed (${response.status}).`);
  }
  return payload;
};

const notify = (message, isError = false) => {
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  elements.toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3400);
};

const dateLabel = (value) => {
  const date = new Date(`${value}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((date - today) / 86400000);
  const label = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
  return { label: days < 0 ? `Overdue · ${label}` : days === 0 ? "Due today" : label, overdue: days < 0 };
};

const makeIcon = (paths) => {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const [tag, attributes] of paths) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    svg.append(shape);
  }
  return svg;
};

const calendarIcon = () => makeIcon([["rect", { x: "3.5", y: "5", width: "17", height: "15", rx: "2" }], ["path", { d: "M7 3v4M17 3v4M4 9h16" }]]);
const checkIcon = () => makeIcon([["path", { d: "m5 12 4 4L19 6" }]]);

const filteredGoals = () => state.goals.filter((goal) => {
  if (state.view === "active" && goal.completed) return false;
  if (state.view === "completed" && !goal.completed) return false;
  if (state.category !== "all" && goal.category !== state.category) return false;
  return goal.name.toLocaleLowerCase().includes(state.query.toLocaleLowerCase())
    || goal.category.toLocaleLowerCase().includes(state.query.toLocaleLowerCase());
});

const renderGoal = (goal) => {
  const card = document.createElement("article");
  card.className = `goal-card${goal.completed ? " is-complete" : ""}`;
  const toggle = document.createElement("button");
  toggle.className = `goal-check${goal.completed ? " is-complete" : ""}`;
  toggle.type = "button";
  toggle.setAttribute("aria-label", goal.completed ? `Mark ${goal.name} as in progress` : `Complete ${goal.name}`);
  toggle.setAttribute("aria-pressed", String(goal.completed));
  if (goal.completed) toggle.append(checkIcon());
  toggle.addEventListener("click", () => updateGoal(goal.id, { completed: !goal.completed }));

  const main = document.createElement("div");
  main.className = "goal-main";
  const title = document.createElement("h3");
  title.className = "goal-title";
  title.textContent = goal.name;
  const meta = document.createElement("div");
  meta.className = "goal-meta";
  const category = document.createElement("span");
  category.className = "category-pill";
  category.textContent = goal.category;
  meta.append(category);
  if (goal.targetDate) {
    const date = dateLabel(goal.targetDate);
    const dateElement = document.createElement("span");
    dateElement.className = `goal-date${date.overdue && !goal.completed ? " overdue" : ""}`;
    dateElement.append(calendarIcon(), document.createTextNode(date.label));
    meta.append(dateElement);
  }
  main.append(title, meta);

  const actions = document.createElement("div");
  actions.className = "goal-actions";
  const status = document.createElement("span");
  status.className = `goal-status${goal.completed ? " done" : ""}`;
  status.textContent = goal.completed ? "Completed" : "In progress";
  const edit = document.createElement("button");
  edit.className = "goal-action";
  edit.type = "button";
  edit.textContent = "✎";
  edit.title = "Edit goal";
  edit.setAttribute("aria-label", `Edit ${goal.name}`);
  edit.addEventListener("click", () => openDialog(goal));
  const remove = document.createElement("button");
  remove.className = "goal-action";
  remove.type = "button";
  remove.textContent = "×";
  remove.title = "Delete goal";
  remove.setAttribute("aria-label", `Delete ${goal.name}`);
  remove.addEventListener("click", () => deleteGoal(goal));
  actions.append(status, edit, remove);
  card.append(toggle, main, actions);
  return card;
};

const renderEmpty = (hasGoals) => {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  const illustration = document.createElement("span");
  illustration.className = "empty-illustration";
  illustration.textContent = hasGoals ? "⌕" : "✳";
  const title = document.createElement("strong");
  title.textContent = hasGoals ? "No goals match this view" : "Your next chapter starts here";
  const message = document.createElement("p");
  message.textContent = hasGoals
    ? "Try a different search or category."
    : "Add a goal and give yourself something exciting to work toward.";
  empty.append(illustration, title, message);
  if (!hasGoals) {
    const button = document.createElement("button");
    button.className = "primary-button";
    button.type = "button";
    button.textContent = "Create your first goal";
    button.addEventListener("click", () => openDialog());
    empty.append(button);
  }
  return empty;
};

const renderCategories = () => {
  const current = state.category;
  const categories = [...new Set(state.goals.map((goal) => goal.category))].sort((a, b) => a.localeCompare(b));
  elements.categoryFilter.replaceChildren();
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All categories";
  elements.categoryFilter.append(allOption);
  for (const value of categories) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    elements.categoryFilter.append(option);
  }
  elements.categoryFilter.value = categories.includes(current) ? current : "all";
  state.category = elements.categoryFilter.value;
};

const renderChart = (complete, total) => {
  const canvas = elements.canvas;
  canvas.setAttribute("aria-label", `Goal progress: ${complete} completed out of ${total} goals.`);
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.scale(ratio, ratio);
  const width = rect.width;
  const height = rect.height;
  const padding = { top: 13, right: 7, bottom: 10, left: 7 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const progress = total ? complete / total : 0.18;
  const base = padding.top + chartHeight * (0.73 - progress * 0.37);
  const points = [
    [padding.left, padding.top + chartHeight * 0.81],
    [padding.left + chartWidth * 0.19, padding.top + chartHeight * 0.66],
    [padding.left + chartWidth * 0.39, padding.top + chartHeight * (0.69 - progress * 0.14)],
    [padding.left + chartWidth * 0.62, padding.top + chartHeight * (0.45 - progress * 0.17)],
    [padding.left + chartWidth * 0.82, base + chartHeight * 0.08],
    [padding.left + chartWidth, padding.top + chartHeight * (0.2 + (1 - progress) * 0.18)],
  ];

  context.strokeStyle = "#ebe8f7";
  context.lineWidth = 1;
  context.setLineDash([3, 5]);
  for (let index = 0; index < 3; index += 1) {
    const y = padding.top + chartHeight * (0.25 + index * 0.28);
    context.beginPath();
    context.moveTo(padding.left, y);
    context.lineTo(width - padding.right, y);
    context.stroke();
  }
  context.setLineDash([]);

  const drawCurve = (target) => {
    target.beginPath();
    target.moveTo(...points[0]);
    for (let index = 0; index < points.length - 1; index += 1) {
      const current = points[index];
      const next = points[index + 1];
      const middle = (current[0] + next[0]) / 2;
      target.bezierCurveTo(middle, current[1], middle, next[1], next[0], next[1]);
    }
  };
  drawCurve(context);
  context.lineTo(width - padding.right, height);
  context.lineTo(padding.left, height);
  context.closePath();
  const gradient = context.createLinearGradient(0, padding.top, 0, height);
  gradient.addColorStop(0, "#9385e044");
  gradient.addColorStop(1, "#9385e000");
  context.fillStyle = gradient;
  context.fill();

  drawCurve(context);
  context.strokeStyle = "#8b7add";
  context.lineWidth = 2.5;
  context.lineCap = "round";
  context.stroke();
  const [lastX, lastY] = points[points.length - 1];
  context.beginPath();
  context.arc(lastX, lastY, 4, 0, Math.PI * 2);
  context.fillStyle = "#8b7add";
  context.fill();
  context.beginPath();
  context.arc(lastX, lastY, 7, 0, Math.PI * 2);
  context.fillStyle = "#8b7add25";
  context.fill();
};

const render = () => {
  const complete = state.goals.filter((goal) => goal.completed).length;
  const total = state.goals.length;
  document.querySelector("#total-count").textContent = String(total);
  document.querySelector("#active-count").textContent = String(total - complete);
  document.querySelector("#completed-count").textContent = String(complete);
  document.querySelector("#completion-rate").textContent = String(total ? Math.round((complete / total) * 100) : 0);
  document.querySelector("#nav-count").textContent = String(total);
  document.querySelector("#heading-count").textContent = String(filteredGoals().length);
  document.querySelector("#insight-description").textContent = total
    ? `${complete} of ${total} ${total === 1 ? "goal has" : "goals have"} found their finish line. Keep going.`
    : "Every goal you set is a promise to your future self.";
  document.querySelector("#insight-badge").textContent = complete
    ? `${complete} ${complete === 1 ? "goal" : "goals"} in the books`
    : "You're building momentum";
  const filtered = filteredGoals();
  elements.list.classList.toggle("grid-layout", state.layout === "grid");
  if (!filtered.length) {
    elements.list.replaceChildren(renderEmpty(total > 0));
  } else {
    elements.list.replaceChildren(...filtered.map(renderGoal));
  }
  renderCategories();
  renderChart(complete, total);
};

const refreshGoals = async () => {
  const payload = await request("/api/goals");
  if (!Array.isArray(payload.goals)) throw new Error("The goals response was not in the expected format.");
  state.goals = payload.goals;
  render();
};

const openDialog = (goal) => {
  elements.form.reset();
  elements.error.textContent = "";
  elements.id.value = goal ? String(goal.id) : "";
  elements.name.value = goal?.name ?? "";
  elements.category.value = goal?.category ?? "";
  elements.date.value = goal?.targetDate ?? "";
  document.querySelector("#dialog-title").textContent = goal ? "Edit your goal" : "Set a goal";
  document.querySelector("#save-goal").innerHTML = goal ? "Save changes <span aria-hidden=\"true\">→</span>" : "Create goal <span aria-hidden=\"true\">→</span>";
  elements.dialog.showModal();
  window.requestAnimationFrame(() => elements.name.focus());
};

const updateGoal = async (id, changes) => {
  try {
    await request(`/api/goals/${id}`, { method: "PATCH", body: JSON.stringify(changes) });
    await refreshGoals();
    notify(changes.completed === undefined ? "Goal updated." : changes.completed ? "A little win worth celebrating!" : "Goal moved back to in progress.");
  } catch (error) {
    notify(error.message, true);
  }
};

const deleteGoal = async (goal) => {
  if (!window.confirm(`Delete "${goal.name}"? This can't be undone.`)) return;
  try {
    await request(`/api/goals/${goal.id}`, { method: "DELETE" });
    await refreshGoals();
    notify("Goal deleted.");
  } catch (error) {
    notify(error.message, true);
  }
};

document.querySelector("#add-goal-button").addEventListener("click", () => openDialog());
document.querySelector("#close-dialog").addEventListener("click", () => elements.dialog.close());
document.querySelector("#cancel-dialog").addEventListener("click", () => elements.dialog.close());
elements.dialog.addEventListener("click", (event) => {
  if (event.target === elements.dialog) elements.dialog.close();
});

elements.form.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.error.textContent = "";
  const id = elements.id.value;
  const payload = {
    name: elements.name.value.trim(),
    category: elements.category.value.trim() || "Personal growth",
    targetDate: elements.date.value || null,
  };
  const saveButton = document.querySelector("#save-goal");
  saveButton.disabled = true;
  try {
    await request(id ? `/api/goals/${id}` : "/api/goals", {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    });
    elements.dialog.close();
    await refreshGoals();
    notify(id ? "Your goal is up to date." : "A new goal. A fresh start.");
  } catch (error) {
    elements.error.textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
});

elements.search.addEventListener("input", () => {
  state.query = elements.search.value.trim();
  render();
});
elements.categoryFilter.addEventListener("change", () => {
  state.category = elements.categoryFilter.value;
  render();
});
document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("active", item === button));
    const label = state.view === "all" ? "Overview" : state.view === "active" ? "In progress" : "Completed";
    document.querySelector(".breadcrumb strong").textContent = label;
    document.querySelector("#goals-heading").firstChild.textContent = state.view === "all" ? "Your goals " : `${label} goals `;
    render();
  });
});
document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => {
    state.layout = button.dataset.layout;
    document.querySelectorAll(".view-button").forEach((item) => item.classList.toggle("selected", item === button));
    render();
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    elements.search.focus();
  }
});
window.addEventListener("resize", () => renderChart(
  state.goals.filter((goal) => goal.completed).length,
  state.goals.length,
));

refreshGoals().catch((error) => {
  elements.list.replaceChildren();
  const failure = document.createElement("div");
  failure.className = "error-state";
  const title = document.createElement("strong");
  title.textContent = "We couldn't load your goals.";
  const message = document.createElement("span");
  message.textContent = error.message;
  const retry = document.createElement("button");
  retry.className = "secondary-button";
  retry.type = "button";
  retry.textContent = "Try again";
  retry.addEventListener("click", () => {
    elements.list.replaceChildren(Object.assign(document.createElement("div"), {
      className: "loading-state",
      textContent: "Finding your goals...",
    }));
    refreshGoals().catch((retryError) => {
      elements.list.replaceChildren();
      const retryFailure = document.createElement("div");
      retryFailure.className = "error-state";
      retryFailure.textContent = retryError.message;
      elements.list.append(retryFailure);
    });
  });
  failure.append(title, message, retry);
  elements.list.append(failure);
});
