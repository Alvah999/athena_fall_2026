
const API = "https://pokeapi.co/api/v2";
const PAGE_SIZE = 24;
const MAX_ID = 1025;

const IMG_URL =
    "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const grid = document.getElementById("grid");
const typeFilters = document.getElementById("type-filters");
const sectionTitle = document.getElementById("section-title");
const statusEl = document.getElementById("status");
const loadBtn = document.getElementById("load-more");
const modal = document.getElementById("modal");
const modalClose = document.getElementById("modal-close");
const modalBody = document.getElementById("modal-body");

const TYPES = [
    "normal", "fire", "water", "grass", "electric",
    "ice", "fighting", "poison", "ground", "flying",
    "psychic", "bug", "rock", "ghost", "dragon",
    "dark", "steel", "fairy"
];

const state = {
    offset: 0,
    type: "all",
    typeList: []
};

// ------------------------------
// STATUS
// ------------------------------

function setStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.classList.toggle("error", isError);
}

// ------------------------------
// FETCH API
// ------------------------------

async function fetchJSON(url) {
    const response = await fetch(url);

    if (response.status === 404) {
        throw new Error("Pokémon not found.");
    }

    if (!response.ok) {
        throw new Error("Server error: " + response.status);
    }

    return response.json();
}
let allPokemon = [];
async function getAllPokemon() {
    try {
        const data = await fetchJSON(
            `${API}/pokemon?limit=${MAX_ID}&offset=0`
        );

        allPokemon = data.results.map((p) => ({
            name: p.name,
            id: getIdfromUrl(p.url)
        }));

    } catch (error) {
        setStatus(error.message, true);
    }
}
// ------------------------------
// HELPERS
// ------------------------------

function getIdfromUrl(url) {
    const parts = url.split("/").filter(Boolean);
    return Number(parts[parts.length - 1]);
}

function formatNumber(id) {
    return "#" + String(id).padStart(3, "0");
}

// ------------------------------
// TYPE BUTTONS
// ------------------------------

function createTypeButton() {
    const types = ["all", ...TYPES];

    types.forEach((type) => {
        const btn = document.createElement("button");

        btn.type = "button";
        btn.className = `type-btn type-${type}`;
        btn.dataset.type = type;
        btn.textContent = type;

        if (type === "all") {
            btn.classList.add("active");
        }

        typeFilters.appendChild(btn);
    });
}

// ------------------------------
// RENDER POKEMON CARDS
// ------------------------------

function renderCards(list) {
    list.forEach((pokemon, i) => {
        const card = document.createElement("article");

        card.className = "card";
        card.dataset.id = pokemon.id;
        card.style.animationDelay = `${i * 0.03}s`;

        card.innerHTML = `
            <img
                src="${IMG_URL}${pokemon.id}.png"
                alt="${pokemon.name}"
                loading="lazy"
            >

            <div class="number">
                ${formatNumber(pokemon.id)}
            </div>

            <div class="name">
                ${pokemon.name}
            </div>
        `;

        grid.appendChild(card);
    });
}

// ------------------------------
// LOAD ALL POKEMON
// ------------------------------

async function loadAll(append = false) {
    if (!append) {
        state.offset = 0;
        grid.innerHTML = "";
        sectionTitle.textContent = "All Pokémon";
    }

    setStatus("Loading...");
    loadBtn.disabled = true;

    try {
        const data = await fetchJSON(
            `${API}/pokemon?limit=${PAGE_SIZE}&offset=${state.offset}`
        );

        const list = data.results.map((p) => ({
            name: p.name,
            id: getIdfromUrl(p.url)
        }));

        renderCards(list);

        state.offset += PAGE_SIZE;

        setStatus(`${grid.children.length} Pokémon displayed`);

        loadBtn.classList.toggle("hidden", !data.next);

    } catch (error) {
        setStatus(error.message, true);

    } finally {
        loadBtn.disabled = false;
    }
}

// ------------------------------
// FILTER BY TYPE
// ------------------------------

async function loadType(type) {
    grid.innerHTML = "";
    sectionTitle.textContent = `${type} type Pokémon`;

    setStatus("Loading...");
    loadBtn.classList.add("hidden");

    try {
        const data = await fetchJSON(`${API}/type/${type}`);

        state.typeList = data.pokemon
            .map((item) => ({
                name: item.pokemon.name,
                id: getIdfromUrl(item.pokemon.url)
            }))
            .filter((p) => p.id >= 1 && p.id <= MAX_ID);

        state.offset = 0;

        setStatus(`${state.typeList.length} Pokémon found`);

        showNextTypePage();

    } catch (error) {
        setStatus(error.message, true);
    }
}

function showNextTypePage() {
    const page = state.typeList.slice(
        state.offset,
        state.offset + PAGE_SIZE
    );

    renderCards(page);

    state.offset += PAGE_SIZE;

    loadBtn.classList.toggle(
        "hidden",
        state.offset >= state.typeList.length
    );
}

// ------------------------------
// TYPE FILTER EVENT
// ------------------------------

typeFilters.addEventListener("click", (event) => {
    const btn = event.target.closest(".type-btn");

    if (!btn) return;

    document.querySelectorAll(".type-btn").forEach((b) => {
        b.classList.remove("active");
    });

    btn.classList.add("active");

    state.type = btn.dataset.type;

    if (state.type === "all") {
        loadAll();
    } else {
        loadType(state.type);
    }
});

// ------------------------------
// LOAD MORE BUTTON
// ------------------------------

loadBtn.addEventListener("click", () => {
    if (state.type === "all") {
        loadAll(true);
    } else {
        showNextTypePage();
    }
});

// ------------------------------
// SEARCH BY NAME OR ID
// ------------------------------

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const query = input.value
        .trim()
        .toLowerCase()
        .replace(/^#/, "")
        .replace(/^0+(?=\d)/, "");

    if (query === "") {
        setStatus("Enter a Pokémon name or ID.", true);
        return;
    }

    if (/^\d+$/.test(query)) {
        const id = Number(query);

        if (id < 1 || id > MAX_ID) {
            setStatus(
                `Enter an ID between 1 and ${MAX_ID}.`,
                true
            );
            return;
        }
    }

    await openDetails(query);
});

// ------------------------------
// OPEN POKEMON DETAILS
// ------------------------------

async function openDetails(idOrName) {
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    modalBody.innerHTML = `
        <p class="status" style="padding:24px">
            Loading...
        </p>
    `;

    try {
        const pokemon = await fetchJSON(
            `${API}/pokemon/${encodeURIComponent(idOrName)}`
        );

        renderDetails(pokemon);

        const species = await fetchJSON(pokemon.species.url);

        const entry = species.flavor_text_entries.find(
            (e) => e.language.name === "en"
        );

        if (entry) {
            document.getElementById("flavor").textContent =
                entry.flavor_text.replace(/\s+/g, " ");
        }

        const evolution = await fetchJSON(
            species.evolution_chain.url
        );

        renderEvolution(evolution.chain);

    } catch (error) {
        modalBody.innerHTML = `
            <p class="status error" style="padding:24px">
                ${error.message}
            </p>
        `;
    }
}

// ------------------------------
// RENDER DETAILS
// ------------------------------

function renderDetails(p) {
    const mainType = p.types[0].type.name;

    const typeTags = p.types.map((t) => `
        <span class="tag type-${t.type.name}">
            ${t.type.name}
        </span>
    `).join("");

    const stats = p.stats.map((s) => `
        <div class="stat">
            <span>${s.stat.name}</span>

            <div class="stat-bar">
                <div
                    class="stat-fill"
                    style="width:${(s.base_stat / 255) * 100}%"
                ></div>
            </div>

            <b>${s.base_stat}</b>
        </div>
    `).join("");

    modalBody.innerHTML = `
        <div class="modal-top type-${mainType}">
            <img
                src="${IMG_URL}${p.id}.png"
                alt="${p.name}"
            >

            <h3>${p.name}</h3>

            <div>${formatNumber(p.id)}</div>

            <div>${typeTags}</div>
        </div>

        <div class="modal-content">
            <div class="facts">
                <div>
                    Height <b>${p.height / 10} m</b>
                </div>

                <div>
                    Weight <b>${p.weight / 10} kg</b>
                </div>

                <div>
                    Skills <b>${p.abilities.length}</b>
                </div>
            </div>

            <p id="flavor" class="flavor"></p>

            <h4>Base Stats</h4>

            <div class="modal-stats">
                ${stats}
            </div>

            <h4>Evolution</h4>

            <div id="evolution" class="evolution">
                Loading...
            </div>
        </div>
    `;
}

// ------------------------------
// EVOLUTION CHAIN
// ------------------------------

function flattenChain(node, result = []) {
    result.push({
        name: node.species.name,
        id: getIdfromUrl(node.species.url)
    });

    node.evolves_to.forEach((next) => {
        flattenChain(next, result);
    });

    return result;
}

function renderEvolution(chain) {
    const list = flattenChain(chain);
    const box = document.getElementById("evolution");

    if (list.length === 1) {
        box.textContent = "No evolution for this Pokémon.";
        return;
    }

    box.innerHTML = list.map((p, i) => `
        ${i > 0 ? '<span class="arrow">→</span>' : ''}

        <div class="evo" data-id="${p.id}">
            <img
                src="${IMG_URL}${p.id}.png"
                alt="${p.name}"
            >

            <div>${p.name}</div>
        </div>
    `).join("");
}

// ------------------------------
// CLICK POKEMON CARD
// ------------------------------

grid.addEventListener("click", (event) => {
    const card = event.target.closest(".card");

    if (card) {
        openDetails(card.dataset.id);
    }
});

// ------------------------------
// CLICK EVOLUTION
// ------------------------------

modalBody.addEventListener("click", (event) => {
    const evo = event.target.closest(".evo");

    if (evo) {
        openDetails(evo.dataset.id);
    }
});

// ------------------------------
// CLOSE MODAL
// ------------------------------

modalClose.addEventListener("click", () => {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
});

modal.addEventListener("click", (event) => {
    if (event.target === modal) {
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        modal.classList.add("hidden");
        document.body.style.overflow = "";
    }
});
input.addEventListener("input", () => {
    const query = input.value
        .trim()
        .toLowerCase()
        .replace(/^#/, "")
        .replace(/^0+(?=\d)/, "");

    // Empty input: restore the normal Pokédex
    if (query === "") {
        state.type === "all"
            ? loadAll()
            : loadType(state.type);
        return;
    }

    const results = allPokemon.filter((pokemon) => {
        const nameMatch = pokemon.name.includes(query);
        const idMatch = String(pokemon.id) === query;

        return nameMatch || idMatch;
    });

    grid.innerHTML = "";
    sectionTitle.textContent = `Search: ${query}`;

    renderCards(results);

    setStatus(`${results.length} Pokémon found`);

    loadBtn.classList.add("hidden");
});

// ------------------------------
// INITIAL LOAD
// ------------------------------
async function init() {
    createTypeButton();
    await getAllPokemon();
    await loadAll();
}

init();
