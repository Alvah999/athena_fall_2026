let btn = document.getElementById("myBtn");
console.log(btn);

let title = document.getElementById("heading");
btn.addEventListener("click", function(){
    console.log("Button clicked");

    title.textContent = "Dom was eassy peasy"
    title.style.color = "red"
    title.style.width = "200px"
});

