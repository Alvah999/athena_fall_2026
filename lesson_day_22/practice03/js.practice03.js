let nameInput = document.getElementById("nameInput");
let saveBtn = document.getElementById("saveBtn");

let savedName = localStorage.getItem("name");
if(savedName !== null){
    nameInput.value = savedName;
};

saveBtn.addEventListener("click", () => {
    let text = nameInput.value.trim();

    if(text !== ""){
        localStorage.setItem("name", text)
    }else{
        alert(`Unable to save empty input.`)
    }
});

