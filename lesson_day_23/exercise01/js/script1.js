// 1.1
const myAge = 21;
const herAge = 22;
console.log("Our age difference is: ",  myAge - herAge);


// 1.2
let firstName = Khuslen;
let lastName = Arman;
let age = 21;
console.log(`Hello, my name is ${lastName},  ${firstName} My age is ${age}`);

// 1.3
let min = 125;
let hour = min / 60; 
console.log(hour);


// 2.1
let age = 18;
if(age < 18){
    console.log(`Underage`);
    alert("Underage!")
}else{
    console.log(`Adult`);
};

// 2.2
let temp = 26;
if(temp >= 25){
    console.log(`Маш халуун байна, ус сайн уугаарай!`);
}else if(temp < 10 && temp > 10){
    console.log(`Тав тухтай сайхан өдөр байна.`);
}else if( temp < 10){
    console.log(`Дулаан хувцаслаарай, хүйтэн байна!`);
}

// 2.3
let num = 99;
if(num % 2 === 0){
    console.log("Even number.");
}else{
    console.log("Odd number");
};

// 3.1
function multiply(a, b){
return (a * b)
}

console.log(multiply(2,4));


// 3.2
function isAdult(age){
    if(age > 18){
        return true;
    }else {
        return false;
    }
};

console.log(isAdult(38));


// 3.3
const length = (word) => {
    if(word.length >= 6){
        return true;
    }else{
        return false;
    }
};

console.log(length(sufgywugflawiug));


// 4.1
let btn = document.getElementById("btn");
let title = document.getElementById("title");
btn.addEventListener("click", () => {
    title.textContent = "HI, JAVASCRIPT!"
});

// 4.2
let text = document.getElementById("text");
let input = document.getElementById("input");


input.addEventListener("input", () =>{
    let userInput = input.value;
    text.textContent = userInput;
});

// 4.3
document.body.addEventListener("click", (event) => {
    if(event.target.tagName === "BUTTON") {
        document.body.style.backgroundColor = event.target.textContent;
    }
});

// 5.1
let nameInput = document.getElementById("nameInput");
let save = document.getElementById("save");

save.addEventListener("click", () => {
    let name = nameInput.value;
    localStorage.setItem("names", name);
    nameInput.value = name;
});

//  5.2
 let colors = ["red", "blue", "green", "yellow", "orange", "purple"];
 localStorage.setItem("myColors", JSON.stringify(colors));
 console.log("Colors saved to localStorage:", colors); 

//  5.3
let savedColors = JSON.parse(localStorage.getItem("myColors"));
savedColors.push("Indigo");
console.log("Updated colors:", savedColors);

