const shopName="BORGOL COFEE SHOP";
let costumerName = "Khuslen";
let drinks= "Americano";
let isMember= false;
let paidMoney= 30000;
let lattePrice=10000;
let drinkCounts=2;
let americanoPrice=12000;

if(drinks==="latte"){
    total=lattePrice*drinkCounts;
}

if(drinks==="Americano"){
    total=americanoPrice*drinkCounts;
}

if(isMember===true){
    discount=total*0.10;
}else{
    discount=0;
}
let finalTotal=total-discount;

if(paidMoney>total){
    change=paidMoney-finalTotal;
console.log(`
           ☕ BORGOL COFFEE SHOP        
              COSTUMER RECEIPT  
    ----------------------------------------------
    Costumer:                   ${costumerName}
    Drink                       ${drinks}
    Subtotal                    ${total}
    Membership discount(10%)    ${discount}


    TOTAL                       ${finalTotal}
    Amount paid                 ${paidMoney}
    Change                      ${change}
    ---------------------------------------------
         Thank you for visiting! ☕`);

}


