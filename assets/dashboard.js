Auth.requireLogin();

document.getElementById("currentUser").textContent = Auth.currentUser()?.email || "";
document.getElementById("logoutBtn").onclick = () => { Auth.logout(); location.href = "index.html"; };

const ASSIGNEE_UNASSIGNED = "__unassigned";
const statusOrder = [
  { key: "backlog", label: "Backlog" },
  { key: "inprogress", label: "In Progress" },
  { key: "review", label: "Review" },
  { key: "done", label: "Done" }
];

function ensureTasks() {
  try {
    const loaded = Storage.loadTasks();
    if (Array.isArray(loaded) && loaded.length) {
      return loaded;
    }
  } catch (err) {
    console.error("Failed to load tasks", err);
  }
  const seeded = Storage.sampleTasks();
  Storage.saveTasks(seeded);
  return seeded;
}

let tasks = ensureTasks();

function summarize(tasksList) {
  const totals = { backlog: 0, inprogress: 0, review: 0, done: 0 };
  const grouped = new Map();

  for (const task of tasksList) {
    const status = statusOrder.some(s => s.key === task.status) ? task.status : "backlog";
    totals[status]++;

    const key = task.assignee?.trim() || "Unassigned";
    if (!grouped.has(key)) {
      grouped.set(key, { name: key, total: 0, statuses: { backlog: 0, inprogress: 0, review: 0, done: 0 } });
    }
    const entry = grouped.get(key);
    entry.total++;
    entry.statuses[status]++;
  }

  return { totals, grouped };
}

function render() {
  const { totals, grouped } = summarize(tasks);
  document.getElementById("totalTasks").textContent = tasks.length;
  for (const { key } of statusOrder) {
    const el = document.getElementById(`count-${key}`);
    if (el) el.textContent = totals[key];
  }

  const grid = document.getElementById("assigneeGrid");
  grid.innerHTML = "";

  if (!grouped.size) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No tasks found yet. Use the board to add work items.";
    grid.appendChild(empty);
    return;
  }

  const template = document.getElementById("assigneeTemplate");
  const items = Array.from(grouped.values()).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  for (const item of items) {
    const fragment = template.content.cloneNode(true);
    fragment.querySelector(".assignee-name").textContent = item.name;
    fragment.querySelector(".assignee-total").textContent = item.total;

    for (const { key } of statusOrder) {
      fragment.querySelector(`.status-${key}`).textContent = item.statuses[key];
    }

    const boardLinkValue = item.name === "Unassigned" ? ASSIGNEE_UNASSIGNED : item.name;
    fragment.querySelector(".open-board").href = `board.html?assignee=${encodeURIComponent(boardLinkValue)}`;

    grid.appendChild(fragment);
  }
}

render();

document.getElementById("seedBtn").addEventListener("click", () => {
  tasks = Storage.sampleTasks();
  Storage.saveTasks(tasks);
  render();
});
