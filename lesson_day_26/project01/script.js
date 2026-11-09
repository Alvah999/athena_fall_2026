// =============================================
//  Цаг агаарын апп — СУРАГЧИЙН ЭХЛЭЛ ФАЙЛ
//  TODO гэсэн газруудыг гүйцээж бичээрэй.
// =============================================

const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

// ---- DOM элементүүд (бэлэн) ----
const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const quickCities = document.getElementById("quick-cities");
const statusEl = document.getElementById("status");
const currentEl = document.getElementById("current");
const forecastSection = document.getElementById("forecast-section");
const forecastEl = document.getElementById("forecast");

// WMO цаг агаарын код → [тайлбар, эможи] (бэлэн)
const WEATHER_CODES = {
  0: ["Цэлмэг", "☀️"], 1: ["Ихэвчлэн цэлмэг", "🌤️"], 2: ["Багавтар үүлтэй", "⛅"], 3: ["Үүлэрхэг", "☁️"],
  45: ["Манантай", "🌫️"], 48: ["Хяруутай манан", "🌫️"],
  51: ["Бага зэргийн шиврээ", "🌦️"], 53: ["Шиврээ бороо", "🌦️"], 55: ["Хүчтэй шиврээ", "🌧️"],
  61: ["Бага зэргийн бороо", "🌦️"], 63: ["Бороо", "🌧️"], 65: ["Хүчтэй бороо", "🌧️"],
  71: ["Бага зэргийн цас", "🌨️"], 73: ["Цас", "🌨️"], 75: ["Их цас", "❄️"],
  80: ["Аадар бороо", "🌦️"], 81: ["Аадар бороо", "🌧️"], 82: ["Хүчтэй аадар", "⛈️"],
  95: ["Аянга цахилгаан", "⛈️"], 96: ["Мөндөртэй аянга", "⛈️"], 99: ["Мөндөртэй аянга", "⛈️"],
};

const WEEKDAYS = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

function describeWeather(code) {
  return WEATHER_CODES[code] || ["Тодорхойгүй", "❓"];
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = "status " + type;
}

// ---- TODO 1: хотын нэрээр координат олох ----
// URL: `${GEO_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`
// Хариу: { results: [ { name, country, latitude, longitude } ] }
// results байхгүй бол throw new Error("... хот олдсонгүй")
async function findCity(name) {
  let result = await fetch("{GEO_URL}?name=${encodeURIComponent(name)}&count=1&language=en&format=json");
  let 
}

// ---- TODO 2: координатаар цаг агаар авах ----
// Параметрүүд: latitude, longitude,
//   current = "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day"
//   daily   = "weather_code,temperature_2m_max,temperature_2m_min"
//   timezone = "auto", wind_speed_unit = "ms"
// Зөвлөгөө: new URLSearchParams({...}) ашиглаарай
async function getWeather(lat, lon) {
  // энд бичнэ
}

// ---- TODO 3: одоогийн цаг агаарыг currentEl дотор харуулах ----
// weather.current.temperature_2m, .apparent_temperature, .relative_humidity_2m,
// .wind_speed_10m, .weather_code ашиглана.
// Дууссаны дараа currentEl.classList.remove("hidden")
function renderCurrent(city, weather) {
  // энд бичнэ
}

// ---- TODO 4: 7 хоногийн мэдээ ----
// weather.daily.time (огнооны массив) дээр forEach хийж,
// өдөр бүрт document.createElement("div") үүсгээд forecastEl-д appendChild хийнэ.
// Гарагийн нэр: WEEKDAYS[new Date(dateStr + "T00:00:00").getDay()]
function renderForecast(weather) {
  // энд бичнэ
}

// ---- TODO 5: бүгдийг холбох ----
// 1) setStatus("Ачаалж байна...", "loading")
// 2) try { findCity → getWeather → renderCurrent → renderForecast → setStatus("") }
// 3) catch (error) { setStatus("⚠️ " + error.message, "error") }
async function searchWeather(cityName) {
  // энд бичнэ
}

// ---- TODO 6: event listener-үүд ----
// form "submit" → event.preventDefault() → searchWeather(input.value.trim())
// quickCities "click" → event.target.closest("button[data-city]") → searchWeather(button.dataset.city)


// Эхлэх
searchWeather("Ulaanbaatar");
