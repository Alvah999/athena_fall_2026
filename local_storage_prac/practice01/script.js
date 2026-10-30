// 0
let buttons = document.querySelectorAll("button");
let dark = document.getElementById("dark");
let light = document.getElementById("light");


buttons.forEach((button) => {
    button.addEventListener("click", () => {
        document.body.style.backgroundColor = button.textContent;
    });
});

// 1
dark.addEventListener("click", () => {
    document.body.style.backgroundColor = "black"
    textNum.style.color = "white";

});

light.addEventListener("click", () => {
    document.body.style.backgroundColor = "white"

});

// 2
let counterText = document.getElementById("counterText");

let visits = localStorage.getItem("visitCount");

if (visits === null) {
    visits = 0;
} else {
    visits = Number(visits);
}

visits += 1;

localStorage.setItem("visitCount", visits);

counterText.textContent = `You have visited this web ${visits} times`;


// 3
let nameInput = document.getElementById("nameInput");
let saveBtn = document.getElementById("saveBtn");

let savedNames = localStorage.getItem("savedName");

if(savedNames !== null){
   nameInput.value = savedNames;
};

saveBtn.addEventListener("click", () => {
    let name = nameInput.value;
    localStorage.setItem("savedName", name)
    alert("Saved succesfully")
    nameInput.value = "";
});


// 4
let textNum = document.getElementById("textNum");
let plus = document.getElementById("plus");
let minus = document.getElementById("minus");

let lastCount = localStorage.getItem("myCount");

if(lastCount === null){
    lastCount = 0;
}else{
    lastCount = Number(lastCount);
}




plus.addEventListener("click",() => {
    textNum.textContent++;

    localStorage.setItem("myCount", textNum.textContent)
});
minus.addEventListener("click",() => {
    if(textNum.textContent <= 0){
        textNum.textContent = 0;
    }else {
        textNum.textContent--;
    }

    localStorage.setItem("myCount", textNum.textContent)
});

textNum.textContent = lastCount;

