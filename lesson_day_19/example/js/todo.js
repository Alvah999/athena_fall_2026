let taskInput = document.getElementById("taskInput");
let saveBtn = document.getElementById("saveBtn");
let taskList = document.getElementById("taskList");
let count = 0;
let title = document.getElementById("title");
let addBtn = document.getElementById("addBtn")
let resetBtn = document.getElementById("resetBtn")

addBtn.addEventListener("click", function(){
    count++;
    title.textContent = count;
})

resetBtn.addEventListener("click", function(){
    count = 0;
    title.textContent = count;
})

saveBtn.addEventListener("click", function(){
    console.log(taskInput.value);
    
    let text = taskInput.value;

    if(text !== ""){
        let li = document.createElement("li");
        li.textContent = text;

        taskList.appendChild(li);
    }

    taskInput.value = "";
});

saveBtn.addEventListener("click", function(){

});
