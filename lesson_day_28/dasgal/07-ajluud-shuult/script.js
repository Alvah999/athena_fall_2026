// Дасгал 7: Хийх ажлууд (filter + дахин зурах)
// ------------------------------------------
// API: https://jsonplaceholder.typicode.com/todos?userId=1
// Хариу: 20 ажлын массив
// [ { "id": 1, "title": "delectus aut autem", "completed": false }, ... ]
//
// 1. #list, #info, бүх .filters button-уудыг ол (querySelectorAll).
// 2. Ирсэн бүх ажлыг хадгалах let todos = [] хувьсагч үүсгэ.
// 3. render(items) функц бич:
//      - #list-ийг хоосол (innerHTML = "")
//      - items.forEach → li үүсгэ: дууссан бол "✅", үгүй бол "⬜" + title
//        дууссан бол li-д "done" класс нэм
//      - #info-д "N ажил харагдаж байна" гэж бич
// 4. async function getTodos(): fetch → todos-д хадгал → render(todos)
// 5. Шүүлтийн товч бүрт click listener (forEach ашиглан):
//      - бүх товчноос "active"-г хасаад дарсанд нэм
//      - button.dataset.filter-ээс аль шүүлт болохыг ав
//      - "done" → todos.filter((t) => t.completed)
//        "todo" → todos.filter((t) => !t.completed)
//        "all"  → todos
//      - render(шүүсэн массив)
const info = document.getElementById("info");
const list = document.getElementById("list");
const filters = document.querySelectorAll(".filters");

let todos = [];
function render(items) {
    list.innerHTML = "";
    items.forEach(element => {
        let li = document.createElement("li");
        li.textContent = `${items.completed ? "done" : "Not done"} ${items.title}`;

        if(items.completed) {
            li.classList.add("done");
        }
        list.appendChild(li);

        info.textContent = `${li.element} work is ongoing.`;
    });
}