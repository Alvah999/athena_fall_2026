
let title = document.getElementById("title");
let btn = document.getElementById("btn");

let count = document.getElementById("count");
let plus = document.getElementById("plus");
let counter = 0;

let name = document.getElementById("name");
let hello = document.getElementById("hello");
let result = document.getElementById("result");

let lamp = document.getElementById("lamp");
let button = document.getElementById("switch");

let pass = document.getElementById("pass");
let show = document.getElementById("show");

let fruit = document.getElementById("fruit");
let add = document.getElementById("add");
let list = document.getElementById("list");

let clear = document.getElementById("clear");
let info = document.getElementById("info");
let listFruit = document.getElementById("listFruit");



let a = document.getElementById("a");
let b = document.getElementById("b");
let sum = document.getElementById("sum");
let resultAdd = document.getElementById("resultAdd");

let cart = document.getElementById("cart");
let totalCart = document.getElementById("totalCart");
let resultCart = document.getElementById("resultCart");
let prices = document.querySelector(".price");

let text = document.getElementById("text");
let edit = document.getElementById("edit");

// 1
btn.addEventListener("click", function () {
    title.textContent = "Goodbye!"
});

// 2
plus.addEventListener("click", function () {
    counter++;
    count.textContent = counter;
});

// 3
hello.addEventListener("click", function (event) {
    let input = name.value.trim();
    result.textContent = "Hello " + input;
});

// 4
button.addEventListener("click", function () {
    lamp.classList.toggle("on");
});

// 5
show.addEventListener("click", function () {
    if (pass.type === "password") {
        pass.type = "text"
    } else {
        pass.type = "password"
    };
});

// 6
add.addEventListener("click", function () {
    let li = document.createElement("li");

    li.textContent = fruit.value;


    // 7
    deleteBtn.addEventListener("click", function () {
        fruit.value.remove();
    });
    let value = fruit.value.trim();

    if (value !== "") {
        let li = document.createElement("li");
        let deleteBtn = document.createElement("button");

        li.textContent = value;
        deleteBtn.textContent = "x";


        deleteBtn.addEventListener("click", function () {
            li.remove();

        });


        li.appendChild(deleteBtn);
        list.appendChild(li);

        list.style.listStyle = "decimal"
        fruit.value = "";
    }

    fruit.value = "";

});

// 8
clear.addEventListener("click", function () {
    listFruit.innerHTML = "";
    info.innerHTML = "Жагсаалт хоосон байна";
});

// 9
sum.addEventListener("click", function () {
    resultAdd.textContent = Number(a.value) + Number(b.value);
});

// 10
totalCart.addEventListener("click", function () {
    let resultPrice = 0;
    for (let price of prices) {
        resultPrice += Number(price.textContent);
    }

    resultCart.textContent = resultPrice;

});

// 11
edit.addEventListener("click", function () {
    if (text.isContentEditable === false) {
        text.contentEditable = "true";
        text.focus();
        edit.textContent = "Хадгалах";
    } else {
        text.contentEditable = "false";
        edit.textContent = "Засах";
    }

});

// 8
clear.addEventListener("click", function(){
    listFruit.innerHTML = "";
    info.innerHTML = "Жагсаалт хоосон байна";
});


