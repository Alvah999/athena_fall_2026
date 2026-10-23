
let changeBtn = document.getElementById("changeBtn");
let box = document.getElementById("box");

// 3
let count = 0;
let counter = document.getElementById("counter");
let addBtn = document.getElementById("addBtn");
let decreaseBtn = document.getElementById("decreaseBtn");
let cleanBtn = document.getElementById("cleanBtn");

changeBtn.addEventListener("click", function () {

    box.style.backgroundColor = "red";

});



addBtn.addEventListener("click", function () {
    count++;
    counter.textContent = count;
});
decreaseBtn.addEventListener("click", function () {
    count--;
    counter.textContent = count;
});
cleanBtn.addEventListener("click", function () {
    count = 0;
    counter.textContent = count;
});


// 4
let secretText = document.getElementById("secretText");
let hideBtn = document.getElementById("hideBtn");

hideBtn.addEventListener("click", function () {
    if (secretText.style.display === "none") {
        secretText.style.display = "block"
    }else {
        secretText.style.display = "none"
    }

});

// 5
let noteInput = document.getElementById("noteInput");
let addNoteBtn = document.getElementById("addNoteBtn");
let noteList = document.getElementById("noteList");



addNoteBtn.addEventListener("click", function(){
    console.log(noteInput.value);
    let context = noteInput.value;

    if(context !== ""){
        let list = document.createElement("li")
        list.textContent = context;
        noteList.appendChild(list);
    }

    noteInput.value = ""
    
});