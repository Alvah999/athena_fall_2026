// Дасгал 6: Покемон хайх (input + алдаа шалгах)
// ------------------------------------------
// API: https://pokeapi.co/api/v2/pokemon/{нэр}
//      жишээ: https://pokeapi.co/api/v2/pokemon/pikachu
// Хариу (товчилсон):
// { "name": "pikachu", "height": 4, "weight": 60,
//   "sprites": { "front_default": "https://...png" } }
//
// Олдохгүй нэр бичвэл сервер 404 алдаа буцаана.
//
// 1. #form, #name-input, #result элементүүдийг ол.
// 2. Форм "submit" дээр:
//      - preventDefault()
//      - input-ийн утгыг аваад .trim().toLowerCase() хий (API жижиг үсэг хүлээдэг)
//      - хоосон бол return
// 3. try { ... } catch (error) { ... } ашигла:
//      - fetch хий
//      - response.ok false бол throw new Error("Покемон олдсонгүй")
//      - json → #result-д зураг, нэр, өндөр, жинг харуул
//      - catch дотор: #result-д алдааны мессежийг "error" класстай харуул
// 4. Хайж байх үед #result-д "Хайж байна..." гэж харуул.
const result = document.getElementById("result");
const nameInput = document.getElementById("name-input");
const form = document.getElementById("form");

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim().toLowerCase();
    if (nameInput === "") return;
    pokemon(name);
});



async function pokemon(name) {
    result.textContent = "Loading...";

    try {
        let response = await fetch(
            `https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(name)}`
    );

        if (!response.ok) {
            throw new Error("Error with API");
        }

        const data = await response.json();

        result.innerHTML = `
        <img src="${data.sprites.front_default}" alt="${data.name}">
        <h2>${data.name}</h2>
        <p>${data.height}</p>
        <p>${data.weight}</p>
        `;


    } catch (error) {
        result.innerHTML = `
            <p class="error">${error.message}</p>
        
    `};
};