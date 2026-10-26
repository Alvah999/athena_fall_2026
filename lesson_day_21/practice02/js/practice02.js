// 1
let title = document.getElementById("title");
let btn = document.getElementById("btn");
btn.addEventListener("click", function () {
    if (title.textContent === "Hi") {
        title.textContent = "Bye";
    } else {
        title.textContent = "Hi";

    }
});


// 2
let plus = document.getElementById("plus");
let count = document.getElementById("count");

plus.addEventListener("click", function () {
    count.textContent++;
});


// 3
let name = document.getElementById("name");
let hello = document.getElementById("hello");
let result = document.getElementById("result");

hello.addEventListener("click", function () {
    let nameInput = name.value.trim();
    if (nameInput === "") {
        result.textContent = "Enter your name!";
    } else {
        result.textContent = "Hello, " + nameInput;
    }

    name.value = "";

});


// 4
let lamp = document.getElementById("lamp");
let switchs = document.getElementById("switch");

switchs.addEventListener("click", function () {
    lamp.classList.toggle("on");
});



// 5
let pass = document.getElementById("pass");
let show = document.getElementById("show");

show.addEventListener("click", function () {
    if (pass.type === "password") {
        pass.type = "text";

    } else {
        pass.type = "password";
    }
});

// 6
let fruit = document.getElementById("fruit");
let add = document.getElementById("add");
let list = document.getElementById("list");
let li = document.createElement("li");


add.addEventListener("click", function () {
    if (fruit.value !== "") {

        li.textContent = fruit.value;
        list.appendChild(li);
        fruit.value = "";
    }


});



