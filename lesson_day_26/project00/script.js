// ==========================================================
//  Энд гурван төслийн гол ойлголтууд бүгд орсон:
//   [А] Аниме: fetch, async/await, try/catch, modal, event delegation, timeout
//   [К] Кино: debounce, localStorage + JSON, some/find/filter/sort, null шалгах
//   [Ц] Цаг агаар: хоорондоо хамааралтай 2 fetch, Date, өгөгдлөөр класс солих
// ==========================================================

const API = "https://kitsu.io/api/edge";

const searchInput = document.getElementById("search");
const grid = document.getElementById("grid");
const statusEl = document.getElementById("status");
const favCount = document.getElementById("fav-count");
const tabs = document.querySelectorAll(".tab");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");

const WEEKDAYS = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

let currentList = [];        // дэлгэцэнд байгаа аниме
let favorites = loadFavs();  // [К] localStorage-аас уншина


// ---------- 1. FETCH ----------------------------------------
// [А] Нэг газар fetch хийж, алдааг шалгана.
//     8 секундэд хариу ирэхгүй бол AbortController хүсэлтийг зогсооно.
async function fetchJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error("Сервер алдаа: " + res.status);
    return await res.json();
  } catch (err) {
    if (err.name === "AbortError") throw new Error("Сервер хариу өгөхгүй байна. Дараа дахин оролдоно уу.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Kitsu-гийн өгөгдөл: { id, attributes: { titles, canonicalTitle, posterImage, averageRating } }
function simplify(a) {
  const at = a.attributes;
  return {
    id: a.id,
    title: at.titles?.en || at.canonicalTitle,
    // [К] null шалгах: posterImage байхгүй байж болно
    img: at.posterImage?.small || null,
    // averageRating нь "84.07" гэх мэт 100-аас текст → 10-аас тоо болгоно
    score: at.averageRating ? Number((at.averageRating / 10).toFixed(1)) : 0,
  };
}

async function loadAnime(query = "") {
  statusEl.textContent = "Ачаалж байна...";
  statusEl.className = "";

  const url = query
    ? `${API}/anime?filter[text]=${encodeURIComponent(query)}&page[limit]=12`
    : `${API}/anime?sort=-averageRating&page[limit]=12`;

  try {
    const json = await fetchJSON(url);
    currentList = json.data.map(simplify);
    statusEl.textContent = currentList.length ? "" : "😕 Юу ч олдсонгүй.";
    render(currentList);
  } catch (err) {
    statusEl.textContent = "⚠️ " + err.message;
    statusEl.className = "error";
  }
}


// ---------- 2. DOM-д зурах ----------------------------------
function render(list) {
  grid.innerHTML = "";

  list.forEach((anime) => {
    const card = document.createElement("div");
    card.className = "card";
    card.dataset.id = anime.id;

    // [Ц] Өгөгдлөөс хамаарч класс нэмэх (цаг агаарт температураар өнгө солисонтой адил)
    if (anime.score >= 8) card.classList.add("top");

    const liked = isFav(anime.id);
    const savedText = anime.savedAt ? `<small>Нэмсэн: ${formatDate(anime.savedAt)}</small>` : "";

    card.innerHTML = `
      ${anime.img ? `<img src="${anime.img}" alt="">` : `<div class="no-img">🎞️</div>`}
      <button type="button" class="fav" data-fav="${anime.id}">${liked ? "❤️" : "🤍"}</button>
      <div class="info">
        ${anime.title}
        <small>⭐ ${anime.score || "—"}</small>
        ${savedText}
      </div>
    `;
    grid.appendChild(card);
  });
}

// [Ц] Date объект: "Даваа, 11/9" хэлбэрт оруулах
function formatDate(timestamp) {
  const d = new Date(timestamp);
  return `${WEEKDAYS[d.getDay()]}, ${d.getMonth() + 1}/${d.getDate()}`;
}


// ---------- 3. ДУРТАЙ ЖАГСААЛТ (localStorage) ---------------
// [К] JSON.parse: текстийг массив болгох
function loadFavs() {
  try {
    return JSON.parse(localStorage.getItem("kitsuFavs")) || [];
  } catch {
    return [];
  }
}

// [К] JSON.stringify: массивыг текст болгож хадгалах
function saveFavs() {
  localStorage.setItem("kitsuFavs", JSON.stringify(favorites));
  favCount.textContent = favorites.length;
}

// [К] some: нэг ч гэсэн таарвал true
function isFav(id) {
  return favorites.some((a) => a.id === id);
}

function toggleFav(id) {
  if (isFav(id)) {
    favorites = favorites.filter((a) => a.id !== id);            // [К] filter: хасах
  } else {
    const anime = currentList.find((a) => a.id === id);           // [К] find: олох
    favorites.push({ ...anime, savedAt: Date.now() });
  }
  saveFavs();
}

function showFavs() {
  // [К] sort: хамгийн сүүлд нэмсэн нь эхэнд
  const sorted = [...favorites].sort((a, b) => b.savedAt - a.savedAt);
  statusEl.textContent = sorted.length ? "" : "Дуртай аниме алга. 🤍 дээр дарж нэмээрэй.";
  render(sorted);
}


// ---------- 4. ДЭЛГЭРЭНГҮЙ: ХАМААРАЛТАЙ 2 FETCH -------------
// [Ц] 1-р fetch-ийн хариунаас ангиллын (category) нэрийг аваад, 2-р fetch-д ашиглана
//     (цаг агаарт: хотын нэр → координат → цаг агаар гэсэнтэй адил)
async function openDetails(id) {
  modal.classList.remove("hidden");
  modalBody.innerHTML = "Ачаалж байна...";

  try {
    // 1-р хүсэлт: анимегийн мэдээлэл + ангиллууд (include=categories)
    const json = await fetchJSON(`${API}/anime/${id}?include=categories`);
    const anime = simplify(json.data);
    const at = json.data.attributes;
    const category = json.included?.[0]; // байхгүй байж болно!

    modalBody.innerHTML = `
      <h2>${anime.title}</h2>
      <small>⭐ ${anime.score || "—"} · ${at.episodeCount ?? "?"} анги · ${at.startDate || "—"}</small>
      <p>${at.synopsis || "Тайлбар байхгүй."}</p>
      <div id="similar-box"></div>
    `;

    if (!category) return;

    // 2-р хүсэлт: 1-р хариунаас авсан category.attributes.slug-ийг ашиглана
    const slug = category.attributes.slug;
    const similar = await fetchJSON(`${API}/anime?filter[categories]=${slug}&sort=-averageRating&page[limit]=6`);
    const others = similar.data.map(simplify).filter((a) => a.id !== anime.id).slice(0, 5);

    document.getElementById("similar-box").innerHTML = `
      <h3>🎬 "${category.attributes.title}" ангиллын бусад аниме</h3>
      <div class="same-studio">
        ${others.map((a) => `
          <div>${a.img ? `<img src="${a.img}" alt="">` : "🎞️"}${a.title}</div>
        `).join("")}
      </div>
    `;
  } catch (err) {
    modalBody.innerHTML = "⚠️ " + err.message;
  }
}

function closeModal() {
  modal.classList.add("hidden");
}


// ---------- 5. EVENT LISTENER-ҮҮД ---------------------------

// [К] DEBOUNCE: бичиж дуусаад 500мс өнгөрсний дараа л хайна
let timer;
searchInput.addEventListener("input", () => {
  clearTimeout(timer);                  // өмнөх хүлээлтийг цуцлах
  timer = setTimeout(() => {
    setTab("all");
    loadAnime(searchInput.value.trim());
  }, 500);
});

// [А] EVENT DELEGATION: бүх картын дарилтыг нэг listener барина
grid.addEventListener("click", (e) => {
  const favBtn = e.target.closest(".fav");
  if (favBtn) {
    const id = favBtn.dataset.fav;      // Kitsu-д id нь текст ("1555")
    toggleFav(id);
    favBtn.textContent = isFav(id) ? "❤️" : "🤍";
    if (document.querySelector(".tab.active").dataset.tab === "fav") showFavs();
    return;
  }
  const card = e.target.closest(".card");
  if (card) openDetails(card.dataset.id);
});

function setTab(name) {
  tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setTab(tab.dataset.tab);
    tab.dataset.tab === "fav" ? showFavs() : render(currentList);
  });
});

// Modal хаах: ✕ товч, гадна дарах, Esc
document.getElementById("close").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });


// ---------- ЭХЛЭХ ------------------------------------------
favCount.textContent = favorites.length;
loadAnime();
