/*let count = 0;
const counter = document.getElementById("counter");


const plusButton = document.getElementById("plus");
plusButton.addEventListener("click", function (){
    count++;
    counter.textContent = count;

});

const minusButton = document.getElementById("minus");
minusButton.addEventListener("click", function(){
    if(count > 0){
        count--;
    }
    counter.textContent = count;
    
} )

const reset = document.getElementById("reset");
reset.addEventListener("click", function ()
{
    count = 0;
    counter.textContent = count;
}); */

const status = document.getElementById("status");
const button = document.getElementById("button");
const head = document.getElementById("head");

button.addEventListener("click", function () {
    
    if (status.textContent === "OFF") {
        status.textContent = "ON"
        button.textContent = "Turn Off"
        head.style.backgroundColor = "yellow";
    } else {
        status.textContent = "OFF"
        button.textContent = "Turn On"
        head.style.backgroundColor = "gray";
    }
});


