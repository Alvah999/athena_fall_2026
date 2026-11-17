// Дасгал 3: Санамсаргүй нохой (анхны fetch)
// ------------------------------------------
// API: https://dog.ceo/api/breeds/image/random
// Хариу: { "message": "https://images.dog.ceo/....jpg", "status": "success" }
//
// 1. #btn, #dog элементүүдийг ол.
// 2. async function getDog() бич:
//      - await fetch(URL)
//      - await response.json()
//      - #dog зургийн src-д data.message-ийг оноо
// 3. Товч дарахад getDog() дуудагдана.
// 4. Хуудас нээгдэхэд нэг удаа getDog() дууд.
//
// Шалга: Console-д console.log(data) хийж хариу ямар байгааг хар!
const box = document.getElementById("box");
const btn = document.getElementById("btn");
const dog = document.getElementById("dog");

async function getDog() {
    try{
        let response = await fetch("https://dog.ceo/api/breeds/image/random");

        let data = await response.json();
        console.log(data);
        
        dog.src = data.message;
    }catch(error){
    }
};

  btn.addEventListener("click", getDog);

    getDog();