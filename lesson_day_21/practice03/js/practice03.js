let msg = document.getElementById("msg");
let counter = document.getElementById("counter");

msg.addEventListener("input", function () {
    let msgInput = msg.value;
    counter.textContent = msgInput.length + "/50";
    if (msgInput.length <= 51) {
        msg.classList.remove("over")
    } else {
        msg.classList.add("over");
    }
});

// 2
let box = document.getElementById("box");
let colors = document.querySelectorAll(".color");


for (let color of colors) {
    color.addEventListener("click", function () {
        box.style.background = color.textContent;
    });
};


// 3
let tabs = document.querySelectorAll(".tab");
let panels = document.querySelectorAll(".panel");

for (let i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener("click", function () {
        for (tab of tabs) {
            tab.classList.remove("active");
        };
        for (let panel of panels) {
            panel.classList.remove("show");
        };

        tabs[i].classList.add("active");
        panels[i].classList.add("show");
    });

};


// 4
let stars = document.querySelectorAll(".star");
let rating = document.getElementById("rating");


for (let i = 0; i < stars.length; i++) {
    stars[i].addEventListener("click", function () {
        for (star of stars) {
            star.classList.remove("on");
        }

        for (let j = 0; j <= i; j++) {
            stars[j].classList.add("on");
        }

        rating.textContent = "Rating " + (i + 1) + "/5";
    });
};


// 5
let questions = document.querySelectorAll(".question");

for (let question of questions) {

    question.addEventListener("click", function () {
        question.nextElementSibling.classList.toggle("open")
    });
}

// 6
let search = document.getElementById("search");
let city = document.querySelectorAll("#cities li");
let info = document.getElementById("info");

search.addEventListener("input", function () {
    let input = search.value.trim().toLowerCase();

    for (let cities of city) {

        if (cities.textContent.toLowerCase().includes(input)) {
            cities.hidden = false;
        } else {
            cities.hidden = true;
        }


    };
    if (found) {
        info.textContent = "";
    } else {
        info.textContent = "No match"
    }

});


// 7
let task = document.getElementById("task");
let add = document.getElementById("add");
let list = document.getElementById("list");


/*
let items = document.querySelectorAll("#list li");

for (let item of items) {
    item.addEventListener("click", function(){
        item.classList.toggle("done");
    });
}

add.addEventListener("click", function(){
    if(task.value.trim() === "") return;

    let li = document.createElement("li")
    li.textContent = task.value;
    list.appendChild(li);

    task.value = "";
});

*/

// event delegation буюу эцэг элемент дээр сонсогч тавьж хүүхэд элементэд хандах


// Зөвхөн ul дээр нэг listener
list.addEventListener("click", function (event) {
    console.log(event.target);

    if (event.target.tagName === "LI") {
        event.target.classList.toggle("done");
    }
});

// Шинэ ажил нэмэх
add.addEventListener("click", function () {
    if (task.value.trim() === "") return;

    let li = document.createElement("li");
    li.textContent = task.value;
    list.appendChild(li);

    task.value = "";
});
