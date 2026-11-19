// Дасгал 8: Хотын цаг агаар (dataset + loading төлөв)
// ------------------------------------------
// API: https://api.open-meteo.com/v1/forecast?latitude=47.92&longitude=106.92&current=temperature_2m,wind_speed_10m
// Хариу (товчилсон):
// { "current": { "temperature_2m": -12.3, "wind_speed_10m": 9.4 } }
//
// 1. #city, #btn, #temp, #info элементүүдийг ол.
// 2. Товч дарахад:
//      - сонгогдсон option-ийг ол: city.options[city.selectedIndex]
//      - түүний dataset.lat, dataset.lon-г ав
//      - URL-ийг template literal-аар бүтээ
// 3. Ачаалж байх үед:
//      - товчийг идэвхгүй болго (btn.disabled = true)
//      - #info-д "Ачаалж байна..." гэж бич
// 4. try / catch / finally ашигла:
//      - try: fetch → json → #temp-д температур (°C), #info-д салхины хурд
//      - catch: #info-д алдааны мессеж
//      - finally: товчийг буцааж идэвхжүүл (btn.disabled = false)

const city = document.getElementById("city");
const btn = document.getElementById("btn");
const temp = document.getElementById("temp");
const info = document.getElementById("info");

btn.addEventListener("click", () => {
    const selected = city.options[city.selectedIndex];


    const lat = selected.dataset.lat;
    const lon = selected.dataset.lon;

    getWeather(lat, lon);

});

async function getWeather(lat, lon) {

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m`;

    btn.disabled = true;
    info.textContent = `Loading...`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error("Couldn't fetch");
        }

        const weather = await response.json();

        temp.textContent = `Temp: ${Math.round(weather.current.temperature_2m)}°C`;

        info.textContent = `Wind speed: ${weather.current.wind_speed_10m}°C`;
       
    } catch (error) {
        info.textContent = error.message;
    } finally {
        btn.disabled = false;
    }

};

function loadSelectedCity() {
    const selected = city.options[city.selectedIndex];

    const lat = selected.dataset.lat;
    const lon = selected.dataset.lon;

    getWeather(lat, lon);
}

btn.addEventListener("click", loadSelectedCity);

city.addEventListener("change", loadSelectedCity);

getWeather(lat, lon);





