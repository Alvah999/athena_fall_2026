console.log(1000);
console.log("Hello, Coffee Shop");

let price = 10000;
let count = 2;

console.log(price);
console.log(count);

count = 3;
console.log(count);

const coffeeName = "Americano";
console.log(coffeeName);

// coffeeName = "Espresso"
// console.log(coffeeName);

let name = "Americano";
let itemPrice = 6000;
let isMember = false;

let total = itemPrice * count;
console.log("Total price:",total);

if(isMember === true) {
    console.log("1000mnt discount for members");
    total = total - 1000;
    
} else {
    console.log("Not a member");
    
}

console.log("Price to pay:",total);

let countOfCup = 2;
let discountRate = 0;

isMember =true;

if(isMember===true && countOfCup>=3){
    discountRate = 0.2;
    console.log("VIP discount 20%");
} else if(countOfCup>=5) {
    discountRate = 0.1;
    console.log("10% discound for bulk order");
} else {
    discountRate= 0;
    console.log("No Discount");
}

let trafficLight = "green";

if(trafficLight==="green"){
    console.log("🟢Go");
} else if(trafficLight==="yellow"){
    console.log("🟡Slow Down");
} else if(trafficLight==="red"){
    console.log("🔴Stop");
}else{
    console.log("Invalid color");
}


console.log("-----------------------------------");
const carTotal = 45000;
const isVip=true;

let deliveryFee ;

if (carTotal>=50000 || isVip===true){
    deliveryFee=0;
    console.log("Free Delivery ");
} else{
    deliveryFee = 5000;
    console.log("Delivery Fee: 5000");
}

// ternary operator
let statusText = deliveryFee === 0 ? "Free Delivery"  : "Delivery fee required";

let finalPayment = carTotal + deliveryFee;

// template litera'
console.log(`Mode: ${statusText}`);
console.log(`Final Payment:${finalPayment}`);













