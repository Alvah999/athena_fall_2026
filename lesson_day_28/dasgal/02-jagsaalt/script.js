// Дасгал 2: Худалдан авалтын жагсаалт
// ------------------------------------------
// 1. #form, #item-input, #list, #total элементүүдийг ол.
// 2. Форм дээр "submit" event listener нэм:
//      - event.preventDefault() → хуудас дахин ачаалагдахгүй
//      - input-ийн утгыг ав (.value), урд хойд талын зайг арилга (.trim())
//      - утга хоосон бол юу ч хийхгүй (return)
//      - document.createElement("li") үүсгээд textContent-д утгыг оноо
//      - #list-д appendChild хий
//      - input-ийг хоосол
//      - #total-ийг шинэчил (зөвлөгөө: list.children.length)
// 3. li дээр дарахад "done" класс нэмэгдэж/хасагддаг болго (classList.toggle).
//      Зөвлөгөө: li үүсгэх үедээ түүн дээр addEventListener нэмж болно.
const form = document.getElementById("form");
const itemInput = document.getElementById("item-input");
const total = document.getElementById("total");
const list = document.getElementById("list");

form.addEventListener("submit", (event) => {
    event.preventDefault();
    let input = itemInput.value.trim();
    if(input === "") return;
    let li = document.createElement("li");
    li.textContent = input;
    list.appendChild(li);
    itemInput.textContent = "";
    total.textContent = list.children.length;

    li.addEventListener("click", (event) => {
        li.classList.toggle("done");
    });

});


