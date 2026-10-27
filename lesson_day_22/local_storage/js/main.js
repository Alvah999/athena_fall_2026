// Save information
localStorage.setItem("username", "Aminkhuslen");

// Call and get information
let savedUser = localStorage.getItem("username");
console.log(savedUser);

// Delete information
localStorage.removeItem("username");

let nameInput = document.getElementById("nameInput");
let saveBtn = document.getElementById("saveBtn");
let clearBtn = document.getElementById("clearBtn");
let welcomeText = document.getElementById("welcomeText");

let storedName = localStorage.getItem("mySavedName");

if(storedName !== null){
    welcomeText.textContent = `Welcome, ${storedName}`
}

saveBtn.addEventListener("click", () => {
    let enteredName = nameInput.value.trim();

    if(enteredName !== ""){
        localStorage.setItem("mySavedName", enteredName)
        welcomeText.textContent = `Welcome, ${enteredName}`

        nameInput.value = "";
    }


});

clearBtn.addEventListener("click", () => {
    localStorage.removeItem("mySavedName");
    welcomeText.textContent = `Hello!`;
    alert("Storage Cleared")
});