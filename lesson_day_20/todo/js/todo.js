// 1. HTML элементүүдийг авах
let input = document.getElementById("input");
let addBtn = document.getElementById("addBtn");
let list = document.getElementById("list");

// 2. "Нэмэх" товч дарахад
addBtn.addEventListener("click", function () {
  let text = input.value.trim();

  // Хоосон бол юу ч хийхгүй
  if (text === "") {
    alert("Ажил бичнэ үү!");
    return;
  }

  // 3. Шинэ элементүүд үүсгэх
  let li = document.createElement("li");

  let span = document.createElement("span");
  span.textContent = text;

  let checkbox = document.createElement("input");
  checkbox.type = "checkbox";

  // 4. ЧЕКЛЭХ
  checkbox.addEventListener("click", function () {
    span.classList.toggle("done");
  });

  let editBtn = document.createElement("button");
  editBtn.textContent = "Засах";
  editBtn.className = "edit-btn";

  // 5. ЗАСАХ
  let oldText = ""; // засахаас өмнөх текстийг хадгална

  editBtn.addEventListener("click", function () {
    if (span.isContentEditable === false) {
      // Засах горимд орох: текстийг бичигддэг болгоно
      oldText = span.textContent;
      span.contentEditable = true;
      span.focus();
      editBtn.textContent = "Хадгалах";
    } else {
      // Хадгалах: хоосон бол хуучин текстийг буцаана
      if (span.textContent.trim() === "") {
        span.textContent = oldText;
      } else {
        span.textContent = span.textContent.trim();
      }
      span.contentEditable = false;
      editBtn.textContent = "Засах";
    }
  });

  // Засаж байхдаа Enter дарвал хадгална
  span.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      editBtn.click();
    }
  });

  let deleteBtn = document.createElement("button");
  deleteBtn.textContent = "Устгах";
  deleteBtn.className = "delete-btn";

  // 6. УСТГАХ
  deleteBtn.addEventListener("click", function () {
    li.remove();
  });

  // 7. Элементүүдийг li дотор, li-г ul дотор хийх
  li.appendChild(checkbox);
  li.appendChild(span);
  li.appendChild(editBtn);
  li.appendChild(deleteBtn);
  list.appendChild(li);

  // Input-ийг цэвэрлэх
  input.value = "";
});