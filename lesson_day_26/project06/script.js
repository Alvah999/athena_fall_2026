const API = "https://pokeapi.co/api/v2";
const PAGE_SIZE = 24;
const MAX_ID = 1025;

const IMG_URL = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/";

const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const typeFilters = document.getElementById("type-filters");
const sectionTitle = document.getElementById("section-title");
const statusEl = document.getElementById("status");
const loadBtn = document.getElementById("load-more");
const modal = document.getElementById("modal");
const modalClose = document.getElementById("modal-close");
const modalBody = document.getElementById("modalBody");

const TYPES = [
    "normal", "fire", "water", "grass", "electric", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "dairy"
];


const state = {
    offset: 0,
    type: "all",
    typeList: []
};

function setStatus(message, isError = false) {

    statusEl.classList.toggle("error", isError);
};

async function fetchJSON(url) {
    const response = await fetch(url);
    if (response.status === 404) {
        throw new Error("Not found. Name or id is incorrect.");
    }
    if (!response.ok) {
        throw new Error("Server problem." + response.status);
    }

    return response.json();
}

function getIdfromUrl(url) {
    const parts = url.split("/").filter(Boolean);
    return Number(parts[parts.length - 1])
}

// #004 formattai bolno
function formatNumber(id) {
    return "#" + String(id).padStart(3, "0");
}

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
    })
}

async function loadAll(append = false) {
    if (!append) {
        state.offset = 0;
        grid.innerhtml = "";
        sectionTitle.textContent = "All Pokemon";
    }

    setStatus("Loading.");
    loadBtn.disabled = true;

    try {
        const data = await fetchJSON(`${API}/pokemon?limit=${PAGE_SIZE}&offset=${state.offset}`);

        console.log(data);


        const list = data.results.map((p) => ({ name: p.name, id: getIdfromUrl(p.url) }));

        console.log(list);

        renderCards(list);
        
    } catch (error) {
        statusEl.textContent = "Error:" + error.message;
    } finally {
        loadBtn.disabled = false;
    }
}

function renderCards(list) {
    list.forEach((pokemon, i) => {
        const card = document.createElement("article");
        card.className = "card";
        card.dataset.id = pokemon.id;
        card.style.animationDelay = `${i * 0.03}s`;

        card.innerHTML = `
        <img src="${IMG_URL}${pokemon.id}.png" alt="${pokemon.name}">
        <div class="number">${formatNumber(pokemon.id)}</div>
        <div class="name">${pokemon.name}</div>
        `;

        grid.appendChild(card);
    });
}

async function loadType(type) {
    grid.innerHTML = "";
    sectionTitle.textContent = `${type} type pokemons`;
    setStatus("Loading...");
    loadBtn.classList.add("hidden");

    try{
        const data = await fetchJSON(`${API}/type/${type}`);

        state.typeList = data.pokemon.map((item)=> ({
            name: item.pokemon.name, id: getIdfromUrl(item.pokemon.url)
        })).filter((p) => p.id <= MAX_ID);
        
        state.offset = 0;
        setStatus(`${state.typeList.length} found pokemons.`);
        showNextTypePafe();

    }catch(error){
        setStatus("Error:" + error.message, true);
    }

    
};

typeFilters.addEventListener("click", ()=> {
    const btn = event.target.closest(".type-btn");
    if(!btn) return;

    document.querySelectorAll(".type-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    state.type = btn.dataset.type;
    state.type === "all" ? loadAll(): loadType(state.type);
});

function showNextTypePafe(){
    const page = state.typeList.slice(state.offset, state.offset + PAGE_SIZE);
    renderCards(page);
}


createTypeButton();
loadAll();

