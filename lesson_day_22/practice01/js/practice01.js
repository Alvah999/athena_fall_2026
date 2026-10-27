let darkBtn = document.getElementById("dark");
let lightBtn = document.getElementById("light");

let savedTheme = localStorage.getItem("theme");
if (savedTheme === "dark") {
    document.body.style.background = "black";
    document.body.style.color = "white";

}

darkBtn.addEventListener("click", () => {
    document.body.style.background = "black";
    document.body.style.color = "white";
    darkBtn.style.background = "grey"
    localStorage.setItem("theme", "dark");
});

lightBtn.addEventListener("click", () => {
    document.body.style.background = "white";
    document.body.style.color = "black";
    localStorage.setItem("theme", "light");
});
