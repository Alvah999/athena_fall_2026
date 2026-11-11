
const API = "https://countriesnow.space/api/v0.1/countries/flag/images";

const searchInput = document.getElementById("searchInput");
const regionFilter = document.getElementById("regionFilter");
const countryContainer = document.getElementById("countryContainer");
const statusEl = document.getElementById("status");

let allCountries = [];

// 1. Fetch countries
async function getCountries() {
    statusEl.textContent = "Loading countries...";

    try {
        const response = await fetch(API);

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        const result = await response.json();

        if (result.error) {
            throw new Error(result.msg || "Failed to load countries");
        }

        allCountries = result.data;

        console.log("Countries loaded:", allCountries.length);

        applyFilters();

    } catch (error) {
        statusEl.textContent = "Error: " + error.message;
        console.error(error);
    }
}

// 2. Render country cards
function renderCountries(countries) {
    countryContainer.innerHTML = "";

    if (countries.length === 0) {
        statusEl.textContent = "No countries found.";
        return;
    }

    statusEl.textContent = "";

    countries.forEach((country) => {
        const card = document.createElement("div");
        card.classList.add("country-card");

        const flag = document.createElement("img");
        flag.src = country.flag;
        flag.alt = country.name + " flag";
        flag.loading = "lazy";

        const info = document.createElement("div");
        info.classList.add("country-info");

        const name = document.createElement("h2");
        name.textContent = country.name;

        info.appendChild(name);
        card.append(flag, info);
        countryContainer.appendChild(card);
    });
}

// 3. Search countries
function applyFilters() {
    const search = searchInput.value.toLowerCase().trim();

    const filtered = allCountries.filter((country) => {
        return country.name.toLowerCase().includes(search);
    });

    renderCountries(filtered);
}

// 4. Event listeners
searchInput.addEventListener("input", applyFilters);

// Hide region filter because this API doesn't return regions
regionFilter.style.display = "none";

// 5. Load countries
getCountries();
