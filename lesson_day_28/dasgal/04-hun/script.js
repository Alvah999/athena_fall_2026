// Дасгал 4: Санамсаргүй хүний карт (дотор дотроо объект)
// ------------------------------------------
// API: https://randomuser.me/api/
// Хариу (товчилсон):
// {
//   "results": [
//     {
//       "name": { "first": "Anna", "last": "Smith" },
//       "email": "anna@example.com",
//       "location": { "country": "Canada" },
//       "picture": { "large": "https://...jpg" }
//     }
//   ]
// }
//
// 1. #btn, #card элементүүдийг ол.
// 2. async function getPerson() бич:
//      - fetch → json
//      - const person = data.results[0];   ← массивын эхний элемент!
// 3. #card-ийн innerHTML-д template literal (`...${}...`) ашиглан:
//      зураг, бүтэн нэр, имэйл, улс-ыг харуул.
// 4. Товч дарахад болон хуудас нээгдэхэд getPerson() дуудагдана.
const btn = document.getElementById("btn");
const card = document.getElementById("card");
const box = document.querySelector(".box");

async function getPerson() {
    try {
        let response = await fetch("https://randomuser.me/api/");
        if (!response.ok) {
            throw new Error("API error");
        }

        let data = await response.json();
        console.log(data);

        const person = data.results[0];        
        
        if(person.gender === "male"){
            box.style.background = "#e3f2fd";
        }else{
            box.style.background = "#fce4ec";
        }

        card.innerHTML = `
        <img src="${person.picture.large}" alt = "picture">
        <h3 class="name" >${person.name.first} ${person.name.last}</h3 >
        <span class="email"> ${person.email}</span>
        <p class="country"> ${person.location.country}</p>
        `;


        
    }catch(error){
        console.log(error);
        
    }

    

};

btn.addEventListener("click", getPerson);

getPerson();
