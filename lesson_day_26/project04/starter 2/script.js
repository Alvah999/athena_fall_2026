// =============================================
//  Кино хайгч — СУРАГЧИЙН ЭХЛЭЛ ФАЙЛ
//  TODO гэсэн газруудыг гүйцээж бичээрэй.
// =============================================

const API = "https://api.tvmaze.com";

// ---- DOM элементүүд (бэлэн) ----
const searchInput = document.getElementById("search-input");
const grid = document.getElementById("grid");
const statusEl = document.getElementById("status");
const sectionTitle = document.getElementById("section-title");
const favCount = document.getElementById("fav-count");
const tabs = document.querySelectorAll(".tab");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");

let currentShows = [];
let favorites = [];

// ---- Туслах функцүүд (бэлэн) ----
function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return div.textContent;
}

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Сервер алдаа буцаалаа (${response.status})`);
  return response.json();
}

// ---- TODO 1: хайлт ----
// URL: `${API}/search/shows?q=${encodeURIComponent(query)}`
// Хариу: [ { score, show: { id, name, image: { medium }, rating: { average }, premiered } } ]
// Анхаар: image нь null байж болно!

async function searchShows(query) {
    try {
        setStatus("Searching...");

        const url = `${API}/search/shows?q=${encodeURIComponent(query)}`;
        const data = await fetchJSON(url);

        currentShows = data;

        renderGrid(currentShows);

        setStatus(`${data.length} shows found`);

    } catch (error) {
        setStatus(error.message, true);
    }
}


// ---- TODO 2: нэг карт үүсгэх ----
// <article class="card" data-id="..."> дотор зураг, нэр, он, үнэлгээ,
// мөн <button class="fav-btn" data-fav="...">🤍</button>

function createCard(show) {
    const card = document.createElement("article");

    card.className = "card";
    card.dataset.id = show.id;

    const liked = favorites.includes(show.id);

    const img = show.image?.medium;

    card.innerHTML = `
        ${img
            ? `<img src="${img}" alt="">`
            : `<div class="no-img">🎞️</div>`
        }

        <button class="fav-btn" data-fav="${show.id}">
            ${liked ? "❤️" : "🤍"}
        </button>

        <div class="info">
            <h3></h3>
            <small>📅 ${show.premiered?.slice(0, 4) ?? "—"}</small>
            <small>⭐ ${show.rating?.average ?? "—"}</small>
        </div>
    `;

    card.querySelector("h3").textContent = show.name;

    return card;
}

function renderGrid(shows) {
  // grid-ийг цэвэрлээд shows бүрт createCard → appendChild
  grid.innerHTML = "";
  shows.forEach((item) => {
    const card = createCard(item.show);
    grid.appendChild(card);
  });
}

// ---- TODO 3: дэлгэрэнгүй цонх ----
// URL: `${API}/shows/${id}?embed=cast`
// Жүжигчид: show._embedded.cast → [{ person: { name, image }, character: { name } }]
// Тайлбар HTML таг агуулдаг тул stripHtml(show.summary) ашиглаарай.
async function openDetails(id) {
  try {
    modal.classList.remove("hidden");

    const response = await fetch(`${API}/shows/${id}?embed=cast`);

    if (!response.ok) {
      throw new Error("Failed to fetch details");
    }

    const show = await response.json();

    modalBody.innerHTML = `
            <h2>${show.name}</h2>
            <p>${stripHtml(show.summary ?? "No summary")}</p>
            <h3>Cast</h3>
            <ul>
                ${show._embedded.cast.map((actor) => `
                    <li>
                        ${actor.person.name}
                        as ${actor.character.name}
                    </li>
                `).join("")}
            </ul>
        `;
  } catch (error) {
    modalBody.textContent = error.message;
  }

}

function closeModal() {
  modal.classList.add("hidden");
}

// ---- TODO 4: debounce хайлт ----
// searchInput "input" event дээр clearTimeout / setTimeout(…, 500) ашиглан
// бичиж дууссаны дараа searchShows дуудна.
let timeoutId;

searchInput.addEventListener("input", () => {
  clearTimeout(timeoutId);

  timeoutId = setTimeout(() => {
    const query = searchInput.value.trim();

    if (query) {
      searchShows(query);
    }

  }, 500);
});

// ---- TODO 5: event delegation ----
// grid "click" → .fav-btn дээр дарсан бол дуртайд нэмэх/хасах,
// .card дээр дарсан бол openDetails(card.dataset.id)
grid.addEventListener("click", (event) => {
  const favBtn = event.target.closest(".fav-btn");

  if (favBtn) {
    const card = favBtn.closest(".card");
    const id = card.dataset.id;

    toggleFav(id);
    return;
  }

  const card = event.target.closest(".card");


  if (card) {
    openDetails(card.dataset.id);
  }

});


// ---- TODO 6: дуртай жагсаалт (localStorage) ----
// favorites массивыг JSON.stringify хийж localStorage-д хадгалах,
// хуудас ачаалагдахад JSON.parse хийж унших. Табаар шүүх.

function saveFavs() {
    localStorage.setItem(
        "favorites",
        JSON.stringify(favorites)
    );
}

function toggleFav(id) {
    id = Number(id);

    if (favorites.includes(id)) {
        favorites = favorites.filter(favId => favId !== id);
    } else {
        favorites.push(id);
    }

    saveFavs();

    favCount.textContent = favorites.length;

    displayShows();
}

let activeTab = "all";

function displayShows() {
    if (activeTab === "favorites") {
        const filtered = currentShows.filter(item =>
            favorites.includes(item.show.id)
        );

        renderGrid(filtered);
        sectionTitle.textContent = "Favorites";
    } else {
        renderGrid(currentShows);
        sectionTitle.textContent = "All Shows";
    }
}

tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        activeTab = tab.dataset.tab;
        displayShows();
    });
});

favCount.textContent = favorites.length;





// ---- Modal хаах (бэлэн) ----
modalClose.addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

// Эхлэх
searchShows("star");
