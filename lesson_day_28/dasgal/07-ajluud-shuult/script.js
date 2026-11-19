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
const buttons = document.querySelectorAll(".filters button");
const inputSearch = document.getElementById("input-search");


let todos = [];

function render(items) {
    list.innerHTML = "";

    items.forEach((todo) => {
        const li = document.createElement("li");

        li.textContent = (todo.completed ? "✅ " : "⬜ ") + todo.title;

        if (todo.completed) {
            li.classList.add("done");
        }

        list.appendChild(li);
    });

    info.textContent = `${items.length} ажил харагдаж байна`;
}

async function getTodos() {
    try {
        const response = await fetch(
            "https://jsonplaceholder.typicode.com/todos"
        );

        if (!response.ok) {
            throw new Error("Failed to fetch todos");
        }

        todos = await response.json();

        render(todos);
    } catch (error) {
        info.textContent = "Мэдээлэл авахад алдаа гарлаа";
        console.error(error);
    }
}

buttons.forEach((button) => {
    button.addEventListener("click", () => {

        buttons.forEach((btn) => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        const filter = button.dataset.filter;

        if (filter === "done") {
            render(todos.filter((t) => t.completed));
        } else if (filter === "todo") {
            render(todos.filter((t) => !t.completed));
        } else {
            render(todos);
        }

    });
});

inputSearch.addEventListener("input", () => {
    const keyword = inputSearch.value.trim().toLowerCase();

    const filtered = todos.filter((todo) =>
        todo.title.toLowerCase().includes(keyword)
    );
    render(filtered);
})

getTodos();
