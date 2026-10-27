let addBtn = document.getElementById("plus");
let minusBtn = document.getElementById("minus");
let counter = document.getElementById("counter");

let savedCounter = localStorage.getItem("count");
if(savedCounter !== null){
    savedCounter = Number(savedCounter);
}else{
    savedCounter = 0;
}

addBtn.addEventListener("click", () => {
    counter.textContent++;
    localStorage.setItem("count", counter.textContent)
});


minusBtn.addEventListener("click", () => {
        counter.textContent--;

        localStorage.setItem("count", counter.textContent)
});

counter.textContent = savedCounter;