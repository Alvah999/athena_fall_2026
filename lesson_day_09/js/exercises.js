// Exercise1.1
const storeName="Emart"
let itemPrice=1500;
console.log(storeName);
console.log(itemPrice);

// Exercise1.2
let price = 2500;
let count= 4;
let totalPrice=(price*count);
console.log("Total Price:",totalPrice);

// Exercise1.3
const bagPrice=300;
totalPrice +=bagPrice;
console.log("Total Price",totalPrice);

// Exercise1.4
let paidAmount = 20000;
let totalPayment= 12500;
let change = (paidAmount-totalPayment);
console.log("Change money:", change);

// Exercise2.1
let paid= 5000;
let priceAmount= 6000;
if(paid>=priceAmount){
    console.log("Purchase succesful");
}else {
    console.log("Not Enough Money");
}

// Exercise2.2
let isMember= true;
let total= 10000;
if(isMember===true){
    total = total-500;
    console.log("Discounted price:", total);
}else{
    console.log("Total Price:", total);
}

// Exercise2.3
let userAge = 16;
const MIN_AGE = 21;
if(userAge>=MIN_AGE){
    console.log("Can purchase");
}else{
    console.log("Underage");
}

// Exercise2.4
let totalPurchase = 35000;
if (totalPurchase>=30000){
    console.log("Free Delivery! Price:", totalPurchase);
}else{
    totalPurchase=totalPurchase+3000;
    console.log("Total Fee With Delivery:", totalPurchase);
}

// Exercise3.1
let isVIP=true;
let itemCount=2;
let inTotal=50000;
let discound;
if(isVIP===true && itemCount>=3){
    discount=inTotal*0.2;
    inTotal=inTotal-discount;
    console.log("Total Price:",inTotal);
}else{
    console.log("No Discount:",inTotal);
}

// Exercise3.2
let isMemberr=false;
let totally = 60000;
let discountt=0;
if(isMemberr===true || totally >=100000){
    discountt=0.1;
}else if(totally >=50000){
    discountt=0.05;
}else{
    discountt=0;
}
finalAmount= totally-(totally*discountt);
console.log("Final Amount:",finalAmount);

// Exercise3.3
let couponCode="SAVE10"
let ttotal = 20000;
if(couponCode==="SAVE10"){
    console.log(ttotal-2000,"1000 deducted as a discount");
}else if(couponCode==="SAVE20"){
    console.log(ttotal-2000, "-2000was deducted");
}else{
    console.log("INVALID COUPON");
}

// Exercise3.4
const unitPrice=4000;
let isClubMember=true;
let quantity=3;
let subtotal = unitPrice*quantity;
let discounttt=0;
if(isClubMember===true&&subtotal >=10000) {
    discounttt=2000;
}else if(isClubMember===true){
    discountt=500;
}else{
    discounttt=0;
} 
let finalTotal = subtotal-discounttt;

// template litera'
console.log(`Final Total:${finalTotal}`);

console.log("Final:", finalTotal);








