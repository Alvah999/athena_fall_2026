// 1 function declaration
function sayHello(){
    console.log("Hi, buddy! 👋");
}

sayHello();

// 2 parameters name is an example
function greet(name){
    console.log(`Hi, ${name}!`);
}

greet("Buzzlighter")
greet("Woody")

// 3 return = save result
function add(a,b){
    return a+b; // нийлбэрийг буцаана, харуулна
} 
let result = add(10,49);
console.log(result);

// 4 arrow functions 
const multiply = function(x,y){
    return x*y;
}; //old way

const multiplyNew = (x,y) => {
    return x*y;
}; //new way

const square = num => num*num;
console.log(square(5)); 

// 5 new, using return
function calculateArea(a, b){
    let area= a*b; // нийлбэрийг буцаана, харуулна
    return area;
}
console.log(calculateArea(3,5));

let room1Area = calculateArea(4,5);
let room2Area = calculateArea(8,10);

let totalArea = room1Area = room2Area;
console.log(`Total area of the building: ${totalArea}m^2`);



