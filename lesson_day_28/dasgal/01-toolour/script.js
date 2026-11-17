// Дасгал 1: Тоолуур
// ------------------------------------------
// 1. getElementById ашиглан #count, #minus, #reset, #plus элементүүдийг ол.
// 2. Тоог хадгалах let хувьсагч үүсгэ (эхлэх утга 0).
// 3. Тоог дэлгэцэнд харуулах updateCount() функц бич:
//      - #count-ийн textContent-д тоог оноо
//      - тоо 0-ээс бага бол "negative" класс нэм, үгүй бол хас (classList)
// 4. Гурван товч бүрт "click" event listener нэм:
//      +1 → тоог 1-ээр нэмээд updateCount()
//      −1 → тоог 1-ээр хасаад updateCount()
//      Тэглэх → тоог 0 болгоод updateCount()

const count = document.getElementById("count");
const minus = document.getElementById("minus");
const plus = document.getElementById("plus");
const reset = document.getElementById("reset");

let counter = 0;
function updateCount(){
    count.textContent = counter;
    if(counter < 0){
        count.classList.add("negative");
    }else{
        count.classList.remove("negative");
    }    
    
    if(counter === 10){
        plus.disabled = true;
    }else {
        plus.disabled = false;
    };
};
    minus.addEventListener("click", (event) => {
        counter--;
        updateCount();
    });



    plus.addEventListener("click", (event) => {
        counter++;
        updateCount();
    })

    reset.addEventListener("click", (event) => {
        count.textContent = 0;

    })
updateCount();