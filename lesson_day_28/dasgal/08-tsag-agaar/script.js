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
