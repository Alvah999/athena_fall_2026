let redBtn = document.getElementById("red");
let greenBtn = document.getElementById("greenBtn");
let indigoBtn = document.getElementsByTagName("indigoBtn");

let savedColor = localStorage.getItem("lastColor");
if(savedColor !== null){
    document.body.style.background = "lastColor";
}

redBtn.addEventListener("click", () =>{
   document.body.style.background = redBtn.textContent;
});

greenBtn.addEventListener("click", () =>{
    document.body.style.background = greenBtn.textContent;
});

indigoBtn.addEventListener("click", () =>{
    document.body.style.background = indigoBtn.textContent;
});

