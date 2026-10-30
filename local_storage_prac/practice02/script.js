let taskInput = document.getElementById("taskInput");
let addBtn = document.getElementById("addBtn");
let taskList = document.getElementById("taskList");

let savedLists = localStorage.getItem("lists");



if(savedLists !== null){
    taskInput.value = savedLists;
}else{
    alert("Empty")
};

addBtn.addEventListener("click", () => {
    let li = document.createElement("li");
    let task = [];
    task.push(taskInput.value);

    taskList.appendChild(li)
});
