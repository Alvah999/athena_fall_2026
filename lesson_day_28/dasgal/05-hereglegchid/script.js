// Дасгал 5: Хэрэглэгчдийн жагсаалт (массив + forEach)
// ------------------------------------------
// API: https://jsonplaceholder.typicode.com/users
// Хариу: 10 хэрэглэгчийн МАССИВ
// [
//   { "id": 1, "name": "Leanne Graham", "email": "Sincere@april.biz",
//     "address": { "city": "Gwenborough" } },
//   ...
// ]
//
// 1. #list, #total элементүүдийг ол.
// 2. async function getUsers() бич:
//      - fetch → json → users (массив)
//      - #total-д массивын уртыг харуул (.length)
//      - users.forEach((user) => { ... }) дотор:
//          li үүсгэж, нэрийг нь бичиж, доор нь <small>-д имэйл, хотыг харуул
//          #list-д appendChild хий
// 3. Хуудас нээгдэхэд getUsers() дууд.
let total = document.getElementById("total");
let list = document.getElementById("list");
let buttonA = document.getElementById("Asort");
let buttonZ = document.getElementById("Zsort");


let users = [];

function render() {
    list.innerHTML = "";

    users.forEach(user => {
        let li = document.createElement("li");
        li.innerHTML = `

           <small>${user.name}</small>
           <small>${user.email}</small>
           <small>${user.address.city}</small>
           `;
        list.appendChild(li);
    });
}

async function getUsers() {
    try {
        let response = await fetch("https://jsonplaceholder.typicode.com/users");

        if (!response.ok) {
            throw new Error("Error with API");
        }

        users = await response.json();

        total.textContent = users.length;

        users.sort((a, b) => a.name.localeCompare(b.name));
        render();


    } catch (error) {
        console.log(error);

    }
};

buttonA.addEventListener("click", () => {
    users.sort((a, b) =>
        a.name.localeCompare(b.name));


    render();
});
buttonZ.addEventListener("click", () => {
    users.sort((a, b) =>
        b.name.localeCompare(a.name));


    render();

});


getUsers();