
const result = document.getElementById("result");
const nameInput = document.getElementById("name-input");
const form = document.getElementById("form");
const suggestions = document.getElementById("suggestions");

let pokemons = [];

// 1. Fetch Pokemon names
async function getPokemons() {
    try {
        const response = await fetch(
            "https://pokeapi.co/api/v2/pokemon?limit=1302"
        );

        if (!response.ok) {
            throw new Error("Pokémon list failed to load");
        }

        const data = await response.json();

        pokemons = data.results;

    } catch (error) {
        result.textContent = error.message;
    }
}

// 2. Fetch one Pokemon's details
async function pokemon(name) {
    result.textContent = "Хайж байна...";

    try {
        const response = await fetch(
            `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(name)}`
        );

        if (!response.ok) {
            throw new Error("Покемон олдсонгүй");
        }

        const data = await response.json();

        const types = data.types
            .map((item) => item.type.name)
            .join(", ");

        const abilities = data.abilities
            .map((item) => item.ability.name)
            .join(", ");

        result.innerHTML = `
            <img src="${data.sprites.front_default}" alt="${data.name}">
            <h2>Name: ${data.name}</h2>
            <p>Height: ${data.height}</p>
            <p>Weight: ${data.weight}</p>
            <p>Type: ${types}</p>
            <p>Abilities: ${abilities}</p>
        `;

    } catch (error) {
        result.innerHTML = `
            <p class="error">${error.message}</p>
        `;
    }
}

// 3. Live search
nameInput.addEventListener("input", () => {
    const keyword = nameInput.value.trim().toLowerCase();

    suggestions.innerHTML = "";

    if (keyword === "") {
        result.innerHTML = "";
        return;
    }

    const filtered = pokemons.filter((p) =>
        p.name.includes(keyword)
    );

    filtered.slice(0, 10).forEach((p) => {
        const li = document.createElement("li");

        li.textContent = p.name;

        li.addEventListener("click", () => {
            nameInput.value = p.name;
            suggestions.innerHTML = "";
            pokemon(p.name);
        });

        suggestions.appendChild(li);
    });
});

// 4. Search button
form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameInput.value.trim().toLowerCase();

    if (name === "") return;

    suggestions.innerHTML = "";
    pokemon(name);
});

// 5. Load names on page opening
getPokemons();
