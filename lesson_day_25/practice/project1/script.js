
"use strict";

// ELEMENTS
const $ = id => document.getElementById(id);

const movieContainer = $("movieContainer");
const searchInput = $("searchInput");
const searchForm = $("searchForm");
const message = $("message");
const genreFilter = $("genreFilter");
const sortFilter = $("sortFilter");

const homeBtn = $("homeBtn");
const favoritesBtn = $("favoritesBtn");
const themeBtn = $("themeBtn");
const discoverSection = $("discoverSection");
const watchlistSection = $("watchlistSection");
const watchlistContainer = $("watchlistContainer");
const watchlistMessage = $("watchlistMessage");

const movieModal = $("movieModal");
const closeModal = $("closeModal");
const modalFavoriteBtn = $("modalFavoriteBtn");

let allMovies = [];
let favorites = [];
let selectedMovie = null;
let previousFocus = null;
let requestNumber = 0;

const FAVORITES_KEY = "spookyvault_favorites";
const THEME_KEY = "spookyvault_theme";

// HELPERS
function rating(movie) {
  return movie.rating?.average ?? null;
}

function genres(movie) {
  return movie.genres?.length
    ? movie.genres.join(", ")
    : "Unknown genre";
}

function poster(movie) {
  return movie.image?.medium || movie.image?.original || "";
}

function isFavorite(id) {
  return favorites.some(movie => movie.id === id);
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch (error) {
    console.error("Could not save watchlist:", error);
  }
}

function loadFavorites() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(FAVORITES_KEY) || "[]"
    );
    favorites = Array.isArray(saved) ? saved : [];
  } catch {
    favorites = [];
  }
}

// API
async function fetchMovies(keyword = "Wednesday") {
  const query = keyword.trim();

  if (!query) {
    message.textContent = "🎃 Enter a show name first!";
    return;
  }

  const currentRequest = ++requestNumber;
  message.textContent = "🦇 Summoning shows...";
  movieContainer.replaceChildren();

  try {
    const url =
      "https://api.tvmaze.com/search/shows?q=" +
      encodeURIComponent(query);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (currentRequest !== requestNumber) return;

    allMovies = data.map(item => item.show);
    genreFilter.value = "all";
    sortFilter.value = "default";

    applyFilters();
  } catch (error) {
    if (currentRequest !== requestNumber) return;

    console.error(error);
    allMovies = [];
    message.textContent =
      "👻 The spirits interrupted your search. Try again!";
  }
}

// MOVIE CARDS
function createMovieCard(movie, index = 0) {
  const card = document.createElement("article");
  card.className = "card";
  card.style.animationDelay = `${Math.min(index, 10) * 0.07}s`;

  const imageUrl = poster(movie);

  if (imageUrl) {
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = `${movie.name} poster`;
    image.loading = "lazy";
    card.appendChild(image);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "poster-placeholder";
    placeholder.textContent = "🎃 No Poster";
    card.appendChild(placeholder);
  }

  const content = document.createElement("div");
  content.className = "card-content";

  const title = document.createElement("h3");
  title.textContent = movie.name;

  const genreText = document.createElement("p");
  genreText.textContent = genres(movie);

  const ratingText = document.createElement("p");
  ratingText.textContent = rating(movie) === null
    ? "⭐ Not rated"
    : `⭐ ${rating(movie)}/10`;

  const detailsBtn = document.createElement("button");
  detailsBtn.textContent = "View Details";
  detailsBtn.addEventListener("click", () => {
    openMovieModal(movie);
  });

  const favoriteBtn = document.createElement("button");
  favoriteBtn.className = "favorite-btn";
  favoriteBtn.textContent = isFavorite(movie.id)
    ? "♥ Remove from Watchlist"
    : "♡ Add to Watchlist";

  favoriteBtn.addEventListener("click", () => {
    toggleFavorite(movie);
  });

  content.append(
    title,
    genreText,
    ratingText,
    detailsBtn,
    favoriteBtn
  );

  card.appendChild(content);
  return card;
}

function renderMovies(movies) {
  movieContainer.replaceChildren();

  if (movies.length === 0) {
    message.textContent = "👻 No shows found in this haunted place.";
    return;
  }

  message.textContent = `🦇 ${movies.length} shows found`;

  const fragment = document.createDocumentFragment();

  movies.forEach((movie, index) => {
    fragment.appendChild(createMovieCard(movie, index));
  });

  movieContainer.appendChild(fragment);
}

// FILTERS
function applyFilters() {
  let results = [...allMovies];

  if (genreFilter.value !== "all") {
    results = results.filter(movie =>
      movie.genres?.includes(genreFilter.value)
    );
  }

  if (sortFilter.value === "highest") {
    results.sort((a, b) =>
      (rating(b) ?? -1) - (rating(a) ?? -1)
    );
  }

  if (sortFilter.value === "lowest") {
    results.sort((a, b) =>
      (rating(a) ?? Infinity) - (rating(b) ?? Infinity)
    );
  }

  if (sortFilter.value === "az") {
    results.sort((a, b) => a.name.localeCompare(b.name));
  }

  renderMovies(results);
}

searchForm.addEventListener("submit", event => {
  event.preventDefault();
  fetchMovies(searchInput.value);
});

genreFilter.addEventListener("change", applyFilters);
sortFilter.addEventListener("change", applyFilters);

// WATCHLIST
function toggleFavorite(movie) {
  if (isFavorite(movie.id)) {
    favorites = favorites.filter(item => item.id !== movie.id);
  } else {
    favorites.push(movie);
  }

  saveFavorites();
  applyFilters();
  renderFavorites();
  updateModalFavoriteButton();
}

function renderFavorites() {
  watchlistContainer.replaceChildren();

  if (favorites.length === 0) {
    watchlistMessage.textContent =
      "👻 Your haunted watchlist is empty.";
    return;
  }

  watchlistMessage.textContent =
    `🎃 ${favorites.length} saved shows`;

  const fragment = document.createDocumentFragment();

  favorites.forEach((movie, index) => {
    fragment.appendChild(createMovieCard(movie, index));
  });

  watchlistContainer.appendChild(fragment);
}

// MODAL
function openMovieModal(movie) {
  selectedMovie = movie;
  previousFocus = document.activeElement;

  $("modalTitle").textContent = movie.name;
  $("modalGenre").textContent = `Genre: ${genres(movie)}`;

  $("modalRating").textContent = rating(movie) === null
    ? "⭐ Not rated"
    : `⭐ ${rating(movie)}/10`;

  $("modalYear").textContent =
    `Year: ${movie.premiered?.slice(0, 4) || "Unknown"}`;

  // TVMaze summaries may contain HTML.
  const summaryElement = document.createElement("div");
  summaryElement.innerHTML = movie.summary || "";

  $("modalSummary").textContent =
    summaryElement.textContent.trim() ||
    "No description available.";

  const image = $("modalImage");
  const imageUrl = poster(movie);

  if (imageUrl) {
    image.src = imageUrl;
    image.alt = `${movie.name} poster`;
    image.hidden = false;
  } else {
    image.removeAttribute("src");
    image.hidden = true;
  }

  updateModalFavoriteButton();

  movieModal.hidden = false;
  document.body.style.overflow = "hidden";
  closeModal.focus();
}

function updateModalFavoriteButton() {
  if (!selectedMovie) return;

  modalFavoriteBtn.textContent = isFavorite(selectedMovie.id)
    ? "♥ Remove from Watchlist"
    : "♡ Add to Watchlist";
}

function hideMovieModal() {
  movieModal.hidden = true;
  document.body.style.overflow = "";
  selectedMovie = null;

  if (previousFocus?.isConnected) {
    previousFocus.focus();
  }
}

closeModal.addEventListener("click", hideMovieModal);

movieModal.addEventListener("click", event => {
  if (event.target === movieModal) {
    hideMovieModal();
  }
});

document.addEventListener("keydown", event => {
  if (movieModal.hidden) return;

  if (event.key === "Escape") {
    hideMovieModal();
  }

  // Keep keyboard focus inside the open modal.
  if (event.key === "Tab") {
    const controls = [...movieModal.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled])'
    )].filter(element => !element.hidden);

    if (!controls.length) return;

    const first = controls[0];
    const last = controls[controls.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  }
});

modalFavoriteBtn.addEventListener("click", () => {
  if (selectedMovie) {
    toggleFavorite(selectedMovie);
  }
});

// NAVIGATION
function showPage(page) {
  const discover = page === "discover";

  discoverSection.hidden = !discover;
  watchlistSection.hidden = discover;

  homeBtn.classList.toggle("active", discover);
  favoritesBtn.classList.toggle("active", !discover);

  if (!discover) renderFavorites();
}

homeBtn.addEventListener("click", () => showPage("discover"));
favoritesBtn.addEventListener("click", () => showPage("favorites"));

$("logo").addEventListener("click", event => {
  event.preventDefault();
  showPage("discover");
});

// THEME
function updateThemeButton() {
  themeBtn.textContent =
    document.body.classList.contains("light") ? "☀️" : "🌙";
}

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light");

  const theme = document.body.classList.contains("light")
    ? "light"
    : "dark";

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.error(error);
  }

  updateThemeButton();
});

// INITIALIZATION
function initializeApp() {
  loadFavorites();

  try {
    if (localStorage.getItem(THEME_KEY) === "light") {
      document.body.classList.add("light");
    }
  } catch (error) {
    console.error(error);
  }

  updateThemeButton();
  renderFavorites();
  fetchMovies("Wednesday");
}

initializeApp();
