
// ==========================================
// DAYFORM - DIGITAL TEMPLATE MARKETPLACE
// DEMO ONLY - NO REAL PAYMENTS
// ==========================================

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);

const STORAGE_KEY = "dayform_marketplace_v1";

// ------------------------------------------
// 1. PRODUCTS
// ------------------------------------------

const products = [
  {
    id: "life",
    name: "Life Planner",
    subtitle: "Жил, сар, долоо хоногийн төлөвлөгч",
    description: "Зорилго, өдөр тутмын ажил, сарын хуанли болон долоо хоногийн төлөвлөлт.",
    category: "personal",
    price: 19000,
    color: "#dce6d8",
    interactive: true
  },
  {
    id: "cycle",
    name: "Cycle & Wellness",
    subtitle: "Мөчлөг ба өөрийгөө хянах",
    description: "Мөчлөг, шинж тэмдэг, сэтгэл санаа болон эрч хүчний тэмдэглэл.",
    category: "personal",
    price: 17000,
    color: "#f2dfe2",
    interactive: false
  },
  {
    id: "student",
    name: "Student Planner",
    subtitle: "Оюутны төлөвлөгч",
    description: "Хичээл, шалгалт, даалгавар, дүн болон суралцах зорилго.",
    category: "education",
    price: 15000,
    color: "#e7e1f1",
    interactive: false
  },
  {
    id: "developer",
    name: "Developer Planner",
    subtitle: "Программ хангамжийн инженер",
    description: "Код бичих roadmap, төсөл, sprint, алдааны бүртгэл.",
    category: "education",
    price: 24000,
    color: "#dce5ed",
    interactive: false
  },
  {
    id: "teacher",
    name: "Teacher Planner",
    subtitle: "Багшийн төлөвлөгч",
    description: "Хичээлийн төлөвлөгөө, ирц, үнэлгээ болон сурагчдын ахиц.",
    category: "education",
    price: 19000,
    color: "#e4e9d7",
    interactive: false
  },
  {
    id: "budget",
    name: "Budget Planner",
    subtitle: "Хувийн санхүү",
    description: "Орлого, зарлага, хуримтлал, өр төлбөр болон сарын төсөв.",
    category: "finance",
    price: 17000,
    color: "#efe4d6",
    interactive: false
  },
  {
    id: "family",
    name: "Family Planner",
    subtitle: "Гэр бүлийн төлөвлөгч",
    description: "Өрхийн төсөв, гэрийн ажил, худалдан авалт болон хамтын зорилго.",
    category: "family",
    price: 22000,
    color: "#e4e9e0",
    interactive: false
  },
  {
    id: "couple",
    name: "Couple Planner",
    subtitle: "Хосуудын төлөвлөгч",
    description: "Хамтын төсөв, хуримтлал, чухал өдрүүд болон зорилго.",
    category: "family",
    price: 19000,
    color: "#f1e2dc",
    interactive: false
  }
];

// ------------------------------------------
// 2. LOCAL STORAGE
// ------------------------------------------

const defaultState = {
  cart: [],
  purchased: [],
  goals: [],
  tasks: []
};

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!stored || typeof stored !== "object") {
      return structuredClone(defaultState);
    }

    return {
      cart: Array.isArray(stored.cart) ? stored.cart : [],
      purchased: Array.isArray(stored.purchased) ? stored.purchased : [],
      goals: Array.isArray(stored.goals) ? stored.goals : [],
      tasks: Array.isArray(stored.tasks) ? stored.tasks : []
    };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    notify("Мэдээлэл хадгалах боломжгүй байна.");
  }
}

function uid() {
  return crypto.randomUUID();
}

function money(value) {
  return value.toLocaleString("mn-MN") + " ₮";
}

function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDate(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

function addDays(date, amount) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
}

function formatDate(date, options = {}) {
  return date.toLocaleDateString("mn-MN", options);
}

function make(tag, text = "", className = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

function button(text, action, className = "secondary") {
  const el = make("button", text, className);
  el.type = "button";
  el.addEventListener("click", action);
  return el;
}

let toastTimer;

function notify(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

// ------------------------------------------
// 3. NAVIGATION
// ------------------------------------------

function showView(name) {
  if (name === "planner" && !state.purchased.includes("life")) {
    notify("Эхлээд Life Planner-ийн demo эрхийг нээнэ үү.");
    return;
  }

  $$(".view").forEach(view => {
    view.classList.toggle("active", view.id === name);
  });

  $$(".nav-link").forEach(link => {
    link.classList.toggle("active", link.dataset.view === name);
  });

  $("#nav").classList.remove("open");
  $("#menuToggle").setAttribute("aria-expanded", "false");

  if (name === "library") renderLibrary();
  if (name === "planner") renderPlanner();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

$$("[data-view]").forEach(el => {
  el.addEventListener("click", event => {
    event.preventDefault();
    showView(el.dataset.view);
  });
});

$("#menuToggle").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open");
  $("#menuToggle").setAttribute("aria-expanded", String(open));
});

$$("[data-close]").forEach(el => {
  el.addEventListener("click", () => {
    document.getElementById(el.dataset.close).close();
  });
});

// ------------------------------------------
// 4. PRODUCT CARDS
// ------------------------------------------

function productCard(product, mode = "shop") {
  const card = make("article", "", "product-card");

  const art = make("div", product.name, "product-art");
  art.style.background = product.color;

  const body = make("div", "", "product-body");
  const category = make("span", "DAYFORM DIGITAL", "eyebrow");
  const title = make("h3", product.name);
  const description = make("p", product.subtitle);

  body.append(category, title, description);

  if (mode === "shop") {
    body.append(make("div", money(product.price), "product-price"));

    const actions = make("div", "", "product-actions");

    actions.append(
      button("Дэлгэрэнгүй", () => openProduct(product.id))
    );

    if (state.purchased.includes(product.id)) {
      actions.append(
        button("Миний загвар", () => showView("library"), "btn")
      );
    } else {
      actions.append(
        button("Сагсанд нэмэх", () => addToCart(product.id), "btn")
      );
    }

    body.append(actions);
  } else {
    const note = make(
      "p",
      product.interactive
        ? "Интерактив төлөвлөгч болон татах файлууд."
        : "Файл татах demo загвар. Интерактив хэсэг хөгжүүлэгдэж байна."
    );

    body.append(note);

    const actions = make("div", "", "product-actions");

    if (product.interactive) {
      actions.append(
        button("Ашиглах", () => showView("planner"), "btn")
      );
    }

    actions.append(
      button("Файлууд", () => openDownloads(product.id))
    );

    body.append(actions);
  }

  card.append(art, body);
  return card;
}

function renderProducts() {
  const featured = $("#featuredProducts");
  featured.replaceChildren();

  products.slice(0, 3).forEach(product => {
    featured.append(productCard(product));
  });

  const query = $("#searchInput").value.trim().toLowerCase();
  const category = $("#categoryFilter").value;

  const filtered = products.filter(product => {
    const matchesSearch =
      (product.name + " " + product.subtitle + " " + product.description)
        .toLowerCase().includes(query);

    const matchesCategory =
      category === "all" || product.category === category;

    return matchesSearch && matchesCategory;
  });

  const grid = $("#shopProducts");
  grid.replaceChildren();

  filtered.forEach(product => grid.append(productCard(product)));

  if (!filtered.length) {
    grid.append(make("p", "Илэрц олдсонгүй."));
  }
}

$("#searchInput").addEventListener("input", renderProducts);
$("#categoryFilter").addEventListener("change", renderProducts);

function openProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  const content = $("#productDetails");
  content.replaceChildren();

  const art = make("div", product.name, "product-art");
  art.style.background = product.color;

  content.append(
    art,
    make("span", "DIGITAL TEMPLATE", "eyebrow"),
    make("h2", product.name),
    make("p", product.description),
    make("p", "Формат: интерактив веб, PDF, Excel, Notion-д импортлох Markdown."),
    make("p", money(product.price), "product-price")
  );

  content.append(
    button(
      state.purchased.includes(id) ? "Миний загварууд" : "Сагсанд нэмэх",
      () => {
        $("#productDialog").close();

        if (state.purchased.includes(id)) {
          showView("library");
        } else {
          addToCart(id);
        }
      },
      "btn"
    )
  );

  $("#productDialog").showModal();
}

// ------------------------------------------
// 5. CART AND DEMO CHECKOUT
// ------------------------------------------

function addToCart(id) {
  if (state.purchased.includes(id)) {
    notify("Энэ загварын demo эрх аль хэдийн нээгдсэн.");
    return;
  }

  if (state.cart.includes(id)) {
    notify("Энэ загвар сагсанд байна.");
    return;
  }

  state.cart.push(id);
  save();
  renderCart();
  renderProducts();
  notify("Сагсанд нэмэгдлээ.");
}

function removeFromCart(id) {
  state.cart = state.cart.filter(item => item !== id);
  save();
  renderCart();
  renderProducts();
}

function renderCart() {
  $("#cartCount").textContent = state.cart.length;

  const container = $("#cartItems");
  container.replaceChildren();

  let total = 0;

  state.cart.forEach(id => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    total += product.price;

    const row = make("div", "", "task-row");
    row.append(
      make("span", product.name),
      make("strong", money(product.price)),
      button("Устгах", () => removeFromCart(id))
    );

    container.append(row);
  });

  if (!state.cart.length) {
    container.append(make("p", "Сагс хоосон байна."));
  }

  $("#cartTotal").textContent = money(total);
  $("#checkoutButton").disabled = state.cart.length === 0;
}

$("#cartOpen").addEventListener("click", () => {
  renderCart();
  $("#cartDialog").showModal();
});

$("#checkoutButton").addEventListener("click", () => {
  if (!state.cart.length) return;

  if (!confirm(
    "DEMO худалдан авалтыг батлах уу?\n" +
    "Бодит төлбөр хийгдэхгүй."
  )) return;

  state.purchased = [
    ...new Set([...state.purchased, ...state.cart])
  ];

  state.cart = [];

  save();
  renderCart();
  renderProducts();

  $("#cartDialog").close();
  showView("library");

  notify("Demo худалдан авалт амжилттай. Загварууд нээгдлээ.");
});

// ------------------------------------------
// 6. PURCHASED LIBRARY
// ------------------------------------------

function renderLibrary() {
  const grid = $("#libraryProducts");
  grid.replaceChildren();

  const owned = products.filter(p => state.purchased.includes(p.id));

  if (!owned.length) {
    const empty = make("div", "", "download-card");
    empty.append(
      make("h3", "Одоогоор загвар алга."),
      make("p", "Дэлгүүрээс загвар сонгож demo худалдан авалт хийгээрэй."),
      button("Дэлгүүр үзэх", () => showView("shop"), "btn")
    );
    grid.append(empty);
    return;
  }

  owned.forEach(product => {
    grid.append(productCard(product, "library"));
  });
}

// ------------------------------------------
// 7. LIFE PLANNER
// ------------------------------------------

const now = new Date();
let selectedDate = dateKey(now);
let monthCursor = new Date(now.getFullYear(), now.getMonth(), 1);
let weekCursor = new Date(now);

let editorType = "task";
let editingId = null;

function showTab(tab) {
  $$(".tab").forEach(el => {
    el.classList.toggle("active", el.dataset.tab === tab);
  });

  $$(".planner-panel").forEach(el => {
    el.classList.toggle("active", el.id === tab + "Panel");
  });
}

$$(".tab").forEach(tab => {
  tab.addEventListener("click", () => showTab(tab.dataset.tab));
});

function openEditor(type, item = null, date = selectedDate) {
  editorType = type;
  editingId = item?.id || null;

  $("#editHeading").textContent =
    item ? "Засах" : type === "goal" ? "Шинэ зорилго" : "Шинэ ажил";

  $("#editTitle").value = item?.title || "";
  $("#editDate").value = item?.date || date;
  $("#editDescription").value = item?.description || "";

  $("#editDateLabel").hidden = type === "goal";
  $("#editDescriptionLabel").hidden = false;

  $("#editDialog").showModal();
}

$("#editForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("#editTitle").value.trim();
  if (!title) return;

  const collection = editorType === "goal" ? state.goals : state.tasks;
  let item = collection.find(x => x.id === editingId);

  if (!item) {
    item = { id: uid(), done: false };
    collection.push(item);
  }

  item.title = title;
  item.description = $("#editDescription").value;

  if (editorType === "task") {
    item.date = $("#editDate").value || dateKey(now);
  }

  save();
  $("#editDialog").close();
  renderPlanner();
  notify("Хадгаллаа.");
});

$("#addGoal").onclick = () => openEditor("goal");
$("#addDayTask").onclick = () => openEditor("task");

function renderYear() {
  const total = state.tasks.length;
  const done = state.tasks.filter(t => t.done).length;

  $("#goalTotal").textContent = state.goals.length;
  $("#taskTotal").textContent = total;
  $("#completion").textContent =
    total ? Math.round(done / total * 100) + "%" : "0%";

  const list = $("#goalList");
  list.replaceChildren();

  state.goals.forEach(goal => {
    const card = make("article", "", "goal-card");
    card.append(
      make("span", "YEARLY GOAL", "eyebrow"),
      make("h3", goal.title),
      make("p", goal.description || "Тайлбар байхгүй."),
      button("Засах", () => openEditor("goal", goal)),
      button("Устгах", () => {
        if (!confirm("Зорилгыг устгах уу?")) return;
        state.goals = state.goals.filter(g => g.id !== goal.id);
        save();
        renderPlanner();
      })
    );
    list.append(card);
  });

  if (!state.goals.length) {
    list.append(make("p", "Эхний зорилгоо нэмээрэй."));
  }
}

function taskRow(task) {
  const row = make("div", "", "task-row");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;

  checkbox.addEventListener("change", () => {
    task.done = checkbox.checked;
    save();
    renderPlanner();
  });

  const title = make("span", task.title);
  if (task.done) title.classList.add("completed");

  row.append(
    checkbox,
    title,
    button("Засах", () => openEditor("task", task)),
    button("Устгах", () => {
      if (!confirm("Ажлыг устгах уу?")) return;
      state.tasks = state.tasks.filter(t => t.id !== task.id);
      save();
      renderPlanner();
    })
  );

  return row;
}

function renderMonth() {
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();

  $("#monthHeading").textContent = formatDate(monthCursor, {
    year: "numeric", month: "long"
  });

  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);

  const grid = $("#calendarGrid");
  grid.replaceChildren();

  for (let i = 0; i < 42; i++) {
    const date = addDays(start, i);
    const key = dateKey(date);

    const count = state.tasks.filter(t => t.date === key).length;

    const day = make("button", "", "calendar-day");
    day.type = "button";
    day.append(make("strong", String(date.getDate())));

    if (count) {
      day.append(make("small", count + " ажил"));
    }

    if (date.getMonth() !== month) day.classList.add("other-month");
    if (key === selectedDate) day.classList.add("selected");
    if (key === dateKey(now)) day.classList.add("today");

    day.addEventListener("click", () => {
      selectedDate = key;

      if (date.getMonth() !== month) {
        monthCursor = new Date(date.getFullYear(), date.getMonth(), 1);
      }

      renderMonth();
    });

    grid.append(day);
  }

  $("#selectedDateHeading").textContent = formatDate(
    parseDate(selectedDate),
    { year: "numeric", month: "long", day: "numeric" }
  );

  const list = $("#selectedDayTasks");
  list.replaceChildren();

  const tasks = state.tasks.filter(t => t.date === selectedDate);

  tasks.forEach(task => list.append(taskRow(task)));

  if (!tasks.length) {
    list.append(make("p", "Энэ өдөр ажил байхгүй."));
  }
}

$("#previousMonth").onclick = () => {
  monthCursor = new Date(
    monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1
  );
  renderMonth();
};

$("#followingMonth").onclick = () => {
  monthCursor = new Date(
    monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1
  );
  renderMonth();
};

$("#currentMonth").onclick = () => {
  monthCursor = new Date(now.getFullYear(), now.getMonth(), 1);
  selectedDate = dateKey(now);
  renderMonth();
};

function renderWeek() {
  const offset = (weekCursor.getDay() + 6) % 7;
  const monday = addDays(weekCursor, -offset);
  const sunday = addDays(monday, 6);

  $("#weekHeading").textContent =
    formatDate(monday) + " – " + formatDate(sunday);

  const names = [
    "Даваа", "Мягмар", "Лхагва", "Пүрэв",
    "Баасан", "Бямба", "Ням"
  ];

  const grid = $("#weekGrid");
  grid.replaceChildren();

  for (let i = 0; i < 7; i++) {
    const date = addDays(monday, i);
    const key = dateKey(date);

    const card = make("article", "", "week-day");
    card.append(
      make("h3", names[i]),
      make("strong", String(date.getDate()))
    );

    state.tasks
      .filter(t => t.date === key)
      .forEach(task => card.append(taskRow(task)));

    card.append(
      button("+ Ажил", () => openEditor("task", null, key))
    );

    grid.append(card);
  }
}

$("#previousWeek").onclick = () => {
  weekCursor = addDays(weekCursor, -7);
  renderWeek();
};

$("#followingWeek").onclick = () => {
  weekCursor = addDays(weekCursor, 7);
  renderWeek();
};

function renderPlanner() {
  renderYear();
  renderMonth();
  renderWeek();
}

// ------------------------------------------
// 8. FILE DOWNLOADS
// ------------------------------------------

// This is a browser-side demo, not protected file delivery.

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function hasAccess(id) {
  if (!state.purchased.includes(id)) {
    notify("Энэ загварын demo эрх нээгдээгүй байна.");
    return false;
  }
  return true;
}

function openDownloads(id) {
  if (!hasAccess(id)) return;

  if (id === "life") {
    showView("planner");
    showTab("export");
    return;
  }

  const product = products.find(p => p.id === id);
  if (!product) return;

  const content =
`# ${product.name}

${product.subtitle}

${product.description}

## Миний зорилго
- [ ] Зорилго 1
- [ ] Зорилго 2

## Миний төлөвлөгөө
| Огноо | Ажил | Төлөв |
| --- | --- | --- |
| | | |

## Тэмдэглэл

`;

  downloadBlob(
    `${product.id}-notion-starter.md`,
    content,
    "text/markdown;charset=utf-8"
  );

  notify("Энэ бүтээгдэхүүний demo Markdown эхлэл загвар татагдлаа.");
}

// PDF: browser print / Save as PDF

$("#downloadPDF").addEventListener("click", () => {
  if (!hasAccess("life")) return;

  const popup = window.open("", "_blank");

  if (!popup) {
    notify("Popup зөвшөөрөөд дахин оролдоно уу.");
    return;
  }

  const doc = popup.document;
  doc.title = "DAYFORM Life Planner";

  const style = doc.createElement("style");
  style.textContent = `
    body { font: 14px Arial, sans-serif; padding: 35px; color: #29372e; }
    h1 { font-size: 30px; }
    h2 { margin-top: 30px; border-bottom: 1px solid #ccc; padding-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; }
    td, th { border: 1px solid #ccc; padding: 10px; text-align: left; }
    @media print { body { padding: 0; } }
  `;
  doc.head.append(style);

  const heading = doc.createElement("h1");
  heading.textContent = "DAYFORM — Life Planner";
  doc.body.append(heading);

  const goalsTitle = doc.createElement("h2");
  goalsTitle.textContent = "Жилийн зорилго";
  doc.body.append(goalsTitle);

  const goalList = doc.createElement("ul");
  state.goals.forEach(goal => {
    const li = doc.createElement("li");
    li.textContent = goal.title + " — " + (goal.description || "");
    goalList.append(li);
  });
  doc.body.append(goalList);

  const taskTitle = doc.createElement("h2");
  taskTitle.textContent = "Ажлын жагсаалт";
  doc.body.append(taskTitle);

  const table = doc.createElement("table");
  const header = doc.createElement("tr");

  ["Огноо", "Ажил", "Төлөв"].forEach(text => {
    const th = doc.createElement("th");
    th.textContent = text;
    header.append(th);
  });

  table.append(header);

  state.tasks.forEach(task => {
    const tr = doc.createElement("tr");

    [
      task.date,
      task.title,
      task.done ? "Дууссан" : "Хийгдээгүй"
    ].forEach(value => {
      const td = doc.createElement("td");
      td.textContent = value;
      tr.append(td);
    });

    table.append(tr);
  });

  doc.body.append(table);

  popup.focus();
  popup.print();
});

// Excel: SheetJS CDN library

$("#downloadExcel").addEventListener("click", () => {
  if (!hasAccess("life")) return;

  if (typeof XLSX === "undefined") {
    notify("Excel сан ачаалагдаагүй. Интернэтээ шалгана уу.");
    return;
  }

  const workbook = XLSX.utils.book_new();

  const goalRows = state.goals.map(g => ({
    "Зорилго": g.title,
    "Тайлбар": g.description || ""
  }));

  const taskRows = state.tasks.map(t => ({
    "Огноо": t.date,
    "Ажил": t.title,
    "Тайлбар": t.description || "",
    "Төлөв": t.done ? "Дууссан" : "Хийгдээгүй"
  }));

  const goalSheet = XLSX.utils.json_to_sheet(
    goalRows.length ? goalRows : [{ "Зорилго": "", "Тайлбар": "" }]
  );

  const taskSheet = XLSX.utils.json_to_sheet(
    taskRows.length ? taskRows : [{
      "Огноо": "", "Ажил": "", "Тайлбар": "", "Төлөв": ""
    }]
  );

  XLSX.utils.book_append_sheet(workbook, goalSheet, "Goals");
  XLSX.utils.book_append_sheet(workbook, taskSheet, "Tasks");

  XLSX.writeFile(workbook, "DAYFORM-Life-Planner.xlsx");
});

// Notion: importable Markdown, not a native duplicate link

$("#downloadNotion").addEventListener("click", () => {
  if (!hasAccess("life")) return;

  const lines = [
    "# DAYFORM — Life Planner",
    "",
    "## Жилийн зорилго",
    ""
  ];

  state.goals.forEach(goal => {
    lines.push(`- [ ] ${goal.title}`);
    if (goal.description) lines.push(`  - ${goal.description}`);
  });

  lines.push("", "## Ажлын жагсаалт", "");
  lines.push("| Огноо | Ажил | Төлөв |");
  lines.push("| --- | --- | --- |");

  state.tasks.forEach(task => {
    const safe = value => String(value || "")
      .replace(/\|/g, "\\|")
      .replace(/\r?\n/g, " ");

    lines.push(
      `| ${safe(task.date)} | ${safe(task.title)} | ` +
      `${task.done ? "Дууссан" : "Хийгдээгүй"} |`
    );
  });

  lines.push("", "## Тэмдэглэл", "");

  downloadBlob(
    "DAYFORM-Life-Planner-Notion.md",
    lines.join("\n"),
    "text/markdown;charset=utf-8"
  );
});

// ------------------------------------------
// 9. INITIALIZE
// ------------------------------------------

renderProducts();
renderCart();
renderLibrary();
renderPlanner();

console.log("DAYFORM DEMO ready. No real payments.");
