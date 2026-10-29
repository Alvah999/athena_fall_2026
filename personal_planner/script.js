
"use strict";

// ---------- YOUR EIGHT WORLDS ----------

const areas = [
  {
    id: "development",
    name: "Development",
    description: "Build something real.",
    accent: "#D8AD78"
  },
  {
    id: "teaching",
    name: "Teaching",
    description: "Share what you know.",
    accent: "#D3BCA2"
  },
  {
    id: "fitness",
    name: "Fitness",
    description: "Stronger every day.",
    accent: "#C98D77"
  },
  {
    id: "chess",
    name: "Chess",
    description: "Think further.",
    accent: "#B9B2A2"
  },
  {
    id: "travel",
    name: "Travel",
    description: "See more of the world.",
    accent: "#91ACAF"
  },
  {
    id: "investing",
    name: "Investing",
    description: "Build your future.",
    accent: "#C3B27D"
  },
  {
    id: "languages",
    name: "Languages",
    description: "Open new worlds.",
    accent: "#AFA6C2"
  },
  {
    id: "budgeting",
    name: "Budgeting",
    description: "Spend with intention.",
    accent: "#B6B48B"
  }
];

// ---------- STORAGE ----------

const STORAGE_KEY = "aka.invicible.v1";

function freshData() {
  return {
    focus: "",
    tasks: [],
    areas: {},
    transactions: []
  };
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") {
      return freshData();
    }

    return { ...freshData(), ...saved };
  } catch {
    return freshData();
  }
}

let data = loadData();

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getAreaData(id) {
  if (!data.areas[id]) {
    data.areas[id] = {
      goals: [],
      journal: "",
      next: ""
    };
  }
  return data.areas[id];
}

// ---------- SMALL DOM HELPERS ----------

const $ = selector => document.querySelector(selector);

function make(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function button(text, action, className = "") {
  const element = make("button", className, text);
  element.type = "button";
  element.addEventListener("click", action);
  return element;
}

function input(placeholder, value = "", className = "small-input") {
  const element = make("input", className);
  element.placeholder = placeholder;
  element.value = value;
  return element;
}

function sectionTitle(text) {
  return make("h3", "section-title", text);
}

function clearPage() {
  const page = $("#page");
  page.replaceChildren();
  page.style.removeProperty("--area-accent");
  return page;
}

function addHeader(page, kicker, title, subtitle = "") {
  page.append(
    make("p", "eyebrow", kicker),
    make("h1", "page-title", title)
  );

  if (subtitle) {
    page.append(make("p", "subtitle", subtitle));
  }
}

function createForm(placeholder, onAdd) {
  const form = make("form", "inline-form");
  const field = input(placeholder);
  field.setAttribute("aria-label", placeholder);

  const addBtn = make("button", "add-button", "+");
  addBtn.type = "submit";
  addBtn.setAttribute("aria-label", "Add");

  form.append(field, addBtn);

  form.addEventListener("submit", event => {
    event.preventDefault();
    const value = field.value.trim();
    if (!value) return;
    onAdd(value);
  });

  return form;
}

function createList(items, onRemove, onToggle = null) {
  const list = make("ul", "plain-list");

  items.forEach((item, index) => {
    const li = make("li");
    const text = make(
      "span",
      "",
      typeof item === "string" ? item : item.text
    );

    if (typeof item !== "string" && item.done) {
      li.classList.add("done");
    }

    if (onToggle) {
      const check = button(
        typeof item !== "string" && item.done ? "✓" : "",
        () => onToggle(index),
        "check-button"
      );
      check.setAttribute("aria-label", "Toggle completed");
      li.append(check);
    }

    const remove = button("✕", () => onRemove(index), "remove-button");
    remove.setAttribute("aria-label", "Remove item");

    li.append(text, remove);
    list.append(li);
  });

  return list;
}

// ---------- OPENING ----------

const hero = $("#hero");
const app = $("#app");

const todayKey = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
};

function showApp(animated = true) {
  app.hidden = false;

  if (!animated) {
    hero.hidden = true;
    render();
    return;
  }

  hero.classList.add("leaving");

  setTimeout(() => {
    hero.hidden = true;
    render();
  }, 650);

  localStorage.setItem("aka.lastVisit", todayKey());
}

$("#enterBtn").addEventListener("click", () => showApp());
$("#skipBtn").addEventListener("click", () => showApp());

if (localStorage.getItem("aka.lastVisit") === todayKey()) {
  showApp(false);
} else {
  app.hidden = true;
}

// ---------- NAVIGATION ----------

const menu = $("#menu");
const menuBtn = $("#menuBtn");
let previousFocus = null;

const routes = [
  { id: "dashboard", name: "Home" },
  ...areas,
  { id: "planner", name: "Planner" },
  { id: "finance", name: "Finance" }
];

function openMenu() {
  previousFocus = document.activeElement;
  menu.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
  $("#closeMenu").focus();
}

function closeMenu() {
  menu.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
  previousFocus?.focus();
}

$("#menuBtn").addEventListener("click", openMenu);
$("#closeMenu").addEventListener("click", closeMenu);

document.addEventListener("keydown", event => {
  if (menu.hidden) return;

  if (event.key === "Escape") {
    closeMenu();
    return;
  }

  if (event.key === "Tab") {
    const controls = [...menu.querySelectorAll("a, button")];
    const first = controls[0];
    const last = controls[controls.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

const menuLinks = $("#menuLinks");

routes.forEach(route => {
  const link = make("a", "", route.name);
  link.href = "#/" + route.id;
  link.addEventListener("click", closeMenu);
  menuLinks.append(link);
});

function navigate(id) {
  location.hash = "#/" + id;
  if (location.hash === "#/" + id) render();
}

function render() {
  if (app.hidden) return;

  const id = location.hash.replace("#/", "") || "dashboard";

  if (id === "dashboard") renderDashboard();
  else if (id === "planner") renderPlanner();
  else if (id === "finance") renderFinance();
  else if (areas.some(area => area.id === id)) renderArea(id);
  else renderDashboard();

  window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", render);

// ---------- DASHBOARD ----------

function greeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning,";
  if (hour < 18) return "Good afternoon,";
  return "Good evening,";
}

function renderDashboard() {
  const page = clearPage();

  addHeader(page, greeting(), "AKA INVICIBLE.", "Your world. Your pace.");

  const columns = make("div", "dashboard-columns");

  // Today's focus
  const focusSection = make("section");
  focusSection.append(sectionTitle("Today's focus"));

  const focus = input(
    "What's important today?",
    data.focus,
    "line-input"
  );

  focus.setAttribute("aria-label", "Today's focus");
  focus.addEventListener("input", () => {
    data.focus = focus.value;
    save();
  });

  focusSection.append(focus);

  // Tasks
  const taskSection = make("section");
  taskSection.append(sectionTitle("Next up"));

  function refreshTasks() {
    renderDashboard();
  }

  taskSection.append(
    createList(
      data.tasks.slice(0, 3),
      index => {
        data.tasks.splice(index, 1);
        save();
        refreshTasks();
      },
      index => {
        data.tasks[index].done = !data.tasks[index].done;
        save();
        refreshTasks();
      }
    )
  );

  taskSection.append(
    createForm("Add a task", value => {
      data.tasks.push({ text: value, done: false });
      save();
      refreshTasks();
    })
  );

  columns.append(focusSection, taskSection);
  page.append(columns);

  // Eight areas
  const spaces = make("section", "spaces");
  spaces.append(sectionTitle("Your spaces"));

  areas.forEach(area => {
    const link = make("a", "space-link");
    link.href = "#/" + area.id;

    const name = make("span", "space-name", area.name);
    const description = make(
      "span",
      "space-description",
      area.description
    );
    const arrow = make("span", "space-arrow", "↗");

    link.append(name, description, arrow);
    spaces.append(link);
  });

  page.append(spaces);

  // Backup controls
  const tools = make("div", "tools");

  tools.append(
    button("Export backup", exportBackup, "secondary-button"),
    button("Import backup", importBackup, "secondary-button")
  );

  page.append(tools);
}

// ---------- INTEREST PAGES ----------

function renderArea(id) {
  const area = areas.find(item => item.id === id);
  const record = getAreaData(id);
  const page = clearPage();

  page.style.setProperty("--area-accent", area.accent);

  const back = make("a", "back-link", "← Back to my world");
  back.href = "#/dashboard";
  page.append(back);

  addHeader(page, "YOUR SPACE", area.name, area.description);
  page.append(make("div", "detail-accent"));

  const columns = make("div", "detail-columns");

  // Goals
  const goalsSection = make("section", "block");
  goalsSection.append(sectionTitle("Goals"));

  goalsSection.append(
    createList(record.goals, index => {
      record.goals.splice(index, 1);
      save();
      renderArea(id);
    })
  );

  goalsSection.append(
    createForm("Add a goal", value => {
      record.goals.push(value);
      save();
      renderArea(id);
    })
  );

  // Next step
  const nextSection = make("section", "block");
  nextSection.append(sectionTitle("Next step"));

  const next = input("What comes next?", record.next);
  next.setAttribute("aria-label", "Next step");

  next.addEventListener("input", () => {
    record.next = next.value;
    save();
  });

  nextSection.append(next);
  columns.append(goalsSection, nextSection);
  page.append(columns);

  // Journal
  const journalSection = make("section", "block");
  journalSection.append(sectionTitle("Journal"));

  const journal = make("textarea", "journal");
  journal.placeholder = "Write your thoughts...";
  journal.setAttribute("aria-label", "Journal");
  journal.value = record.journal;

  journal.addEventListener("input", () => {
    record.journal = journal.value;
    save();
  });

  journalSection.append(journal);
  page.append(journalSection);
}

// ---------- PLANNER ----------

function renderPlanner() {
  const page = clearPage();

  addHeader(page, "YOUR TIME", "The planner.", "Make space for what matters.");

  page.append(sectionTitle("All tasks"));

  page.append(
    createList(
      data.tasks,
      index => {
        data.tasks.splice(index, 1);
        save();
        renderPlanner();
      },
      index => {
        data.tasks[index].done = !data.tasks[index].done;
        save();
        renderPlanner();
      }
    )
  );

  page.append(
    createForm("What needs to be done?", value => {
      data.tasks.push({ text: value, done: false });
      save();
      renderPlanner();
    })
  );
}

// ---------- FINANCE ----------

function renderFinance() {
  const page = clearPage();

  addHeader(page, "YOUR MONEY", "Finance.", "Know where it goes.");

  const balance = data.transactions.reduce((sum, item) => {
    return sum + (item.type === "income" ? item.amount : -item.amount);
  }, 0);

  page.append(make("p", "eyebrow", "RECORDED BALANCE"));

  page.append(
    make(
      "div",
      "finance-total",
      balance.toLocaleString() + " ₮"
    )
  );

  const form = make("form", "finance-form");

  const description = input("Description");
  description.required = true;
  description.setAttribute("aria-label", "Description");

  const amount = input("Amount");
  amount.type = "number";
  amount.min = "0.01";
  amount.step = "0.01";
  amount.required = true;
  amount.setAttribute("aria-label", "Amount");

  const type = make("select", "small-input");
  type.setAttribute("aria-label", "Transaction type");

  ["expense", "income"].forEach(value => {
    const option = make("option", "", value);
    option.value = value;
    type.append(option);
  });

  const addBtn = make("button", "secondary-button", "Add ↗");
  addBtn.type = "submit";

  form.append(description, amount, type, addBtn);

  form.addEventListener("submit", event => {
    event.preventDefault();

    const value = Number(amount.value);
    if (!description.value.trim() || !Number.isFinite(value) || value <= 0) {
      return;
    }

    data.transactions.push({
      description: description.value.trim(),
      amount: value,
      type: type.value
    });

    save();
    renderFinance();
  });

  page.append(form);

  const history = make("section", "spaces");
  history.append(sectionTitle("Transactions"));

  history.append(
    createList(
      data.transactions.map(item => {
        const sign = item.type === "income" ? "+" : "−";
        return `${item.description} · ${sign}${item.amount.toLocaleString()} ₮`;
      }),
      index => {
        data.transactions.splice(index, 1);
        save();
        renderFinance();
      }
    )
  );

  page.append(history);
}

// ---------- BACKUP ----------

function exportBackup() {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "aka-invicible-backup.json";
  link.click();

  URL.revokeObjectURL(url);
}

function importBackup() {
  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = ".json,application/json";

  picker.addEventListener("change", async () => {
    const file = picker.files[0];
    if (!file) return;

    try {
      const parsed = JSON.parse(await file.text());

      if (
        !parsed ||
        typeof parsed !== "object" ||
        !Array.isArray(parsed.tasks) ||
        !Array.isArray(parsed.transactions) ||
        !parsed.areas ||
        typeof parsed.areas !== "object"
      ) {
        throw new Error("Invalid backup");
      }

      if (!confirm("Replace your current saved data?")) return;

      data = { ...freshData(), ...parsed };
      save();
      render();
      alert("Backup imported.");
    } catch {
      alert("This is not a valid backup file.");
    }
  });

  picker.click();
}

// ---------- DATE AND INITIAL PAGE ----------

$("#todayDate").textContent = new Date().toLocaleDateString(
  "en-US",
  { month: "short", day: "numeric" }
);

if (!location.hash) {
  location.hash = "#/dashboard";
}

if (!app.hidden) render();
