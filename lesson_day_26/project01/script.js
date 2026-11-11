
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

// DOM элементүүд
const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const quickCities = document.getElementById("quick-cities");
const statusEl = document.getElementById("status");
const currentEl = document.getElementById("current");
const forecastSection = document.getElementById("forecast-section");
const forecastEl = document.getElementById("forecast");

const WEATHER_CODES = {
  0: ["Цэлмэг", "☀️"],
  1: ["Ихэвчлэн цэлмэг", "🌤️"],
  2: ["Багавтар үүлтэй", "⛅"],
  3: ["Үүлэрхэг", "☁️"],
  45: ["Манантай", "🌫️"],
  48: ["Хяруутай манан", "🌫️"],
  51: ["Бага зэргийн шиврээ", "🌦️"],
  53: ["Шиврээ бороо", "🌦️"],
  55: ["Хүчтэй шиврээ", "🌧️"],
  61: ["Бага зэргийн бороо", "🌦️"],
  63: ["Бороо", "🌧️"],
  65: ["Хүчтэй бороо", "🌧️"],
  71: ["Бага зэргийн цас", "🌨️"],
  73: ["Цас", "🌨️"],
  75: ["Их цас", "❄️"],
  80: ["Аадар бороо", "🌦️"],
  81: ["Аадар бороо", "🌧️"],
  82: ["Хүчтэй аадар", "⛈️"],
  95: ["Аянга цахилгаан", "⛈️"],
  96: ["Мөндөртэй аянга", "⛈️"],
  99: ["Мөндөртэй аянга", "⛈️"]
};

const WEEKDAYS = [
  "Ням", "Даваа", "Мягмар", "Лхагва",
  "Пүрэв", "Баасан", "Бямба"
];

function describeWeather(code) {
  return WEATHER_CODES[code] || ["Тодорхойгүй", "❓"];
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = "status " + type;
}

// TODO 1: Хотын нэрээр координат олох
async function findCity(name) {
  const url = `${GEO_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Хот хайхад алдаа гарлаа");
  }

  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    throw new Error(`${name} хот олдсонгүй`);
  }

  return data.results[0];
}

// TODO 2: Координатаар цаг агаар авах
async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    wind_speed_unit: "ms",
    forecast_days: 7
  });

  const response = await fetch(`${WEATHER_URL}?${params}`);

  if (!response.ok) {
    throw new Error("Цаг агаарын мэдээлэл авч чадсангүй");
  }

  return await response.json();
}

// HTML элемент үүсгэх жижиг туслах функц
function createTextElement(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;

  if (className) {
    element.className = className;
  }

  return element;
}

// TODO 3: Одоогийн цаг агаарыг харуулах
function renderCurrent(city, weather) {
  const current = weather.current;

  const temp = current.temperature_2m;
  const feelsLike = current.apparent_temperature;
  const humidity = current.relative_humidity_2m;
  const wind = current.wind_speed_10m;
  const code = current.weather_code;

  const [description, emoji] = describeWeather(code);

  currentEl.replaceChildren(
    createTextElement("h2", `${city.name}, ${city.country}`),
    createTextElement("h1", `${emoji} ${temp}°C`),
    createTextElement("p", description),
    createTextElement("p", `Мэдрэгдэх: ${feelsLike}°C`),
    createTextElement("p", `Чийгшил: ${humidity}%`),
    createTextElement("p", `Салхи: ${wind} м/с`)
  );

  currentEl.classList.remove("hidden");
}

// TODO 4: 7 хоногийн урьдчилсан мэдээ
function renderForecast(weather) {
  const dates = weather.daily.time;

  // Хуучин мэдээллийг цэвэрлэх
  forecastEl.replaceChildren();

  dates.forEach((dateStr, index) => {
    const dayCard = document.createElement("div");
    dayCard.className = "day-card";

    const dayName = WEEKDAYS[
      new Date(dateStr + "T00:00:00").getDay()
    ];

    const max = weather.daily.temperature_2m_max[index];
    const min = weather.daily.temperature_2m_min[index];
    const code = weather.daily.weather_code[index];

    const [description, emoji] = describeWeather(code);

    dayCard.append(
      createTextElement("h3", dayName),
      createTextElement("p", emoji),
      createTextElement("p", description),
      createTextElement("p", `Өдөр: ${max}°C`),
      createTextElement("p", `Шөнө: ${min}°C`)
    );

    forecastEl.appendChild(dayCard);
  });

  forecastSection.classList.remove("hidden");
}

// TODO 5: Бүх функцийг холбох
async function searchWeather(cityName) {
  setStatus("Ачаалж байна...", "loading");

  try {
    const city = await findCity(cityName);

    const weather = await getWeather(
      city.latitude,
      city.longitude
    );

    renderCurrent(city, weather);
    renderForecast(weather);

    setStatus("");

  } catch (error) {
    setStatus("⚠️ " + error.message, "error");
  }
}

// TODO 6: Event listener-үүд

// Хайлтын форм
form.addEventListener("submit", function(event) {
  event.preventDefault();

  const cityName = input.value.trim();

  if (cityName) {
    searchWeather(cityName);
  }
});

// Түргэн хот сонгох
quickCities.addEventListener("click", function(event) {
  const button = event.target.closest("button[data-city]");

  if (!button) return;

  searchWeather(button.dataset.city);
});

// Хуудас нээгдэхэд Улаанбаатарын мэдээг авах
searchWeather("Ulaanbaatar");
