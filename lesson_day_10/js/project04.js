const AIRLINE_NAME = "Skyline Airways";
const BASE_TICKET_PRICE = 250000;
const BAGGAGE_LIMIT = 20;
let passengerName = "Бат-Эрдэнэ";
let passportNumber = "E12345678";
let isBusinessClass = true;
let baggageWeight = 2;
let hasVIPLounge = true;
let paidAmount = 600000;
let finalFee=0;
let loungeFee=0;
let change=0;
let discount=0;
let vip="";


if (isBusinessClass === true) {
    ticketPrice = BASE_TICKET_PRICE * 2;
} else {
    ticketPrice = BASE_TICKET_PRICE;
}

if (baggageWeight > BAGGAGE_LIMIT) {
    extraBaggageFee = (baggageWeight - BAGGAGE_LIMIT) * 10000;
} else {
    extraBaggageFee = 0;
}

if (hasVIPLounge === true && isBusinessClass === false) {
    loungeFee = 30000;
}
if (isBusinessClass === true && baggageWeight < 20) {
    discount = 20000;

}
if (isBusinessClass === true) {
    vip = "Free Lounge";
    
} else { vip = "Lounge not included" }


finalFee = (ticketPrice + extraBaggageFee + loungeFee) - discount;



if (paidAmount >= finalFee) {
    change = paidAmount - finalFee;
    console.log(`
    ==================================================
        ✈️  Skyline Airways - BOARDING PASS
    ==================================================
    Зорчигч:        ${passengerName} (${passportNumber})
    Ангилал:       
    Ачааны жин:     ${baggageWeight} (${baggageWeight - BAGGAGE_LIMIT})
    VIP Лоунж:      ${vip}
    --------------------------------------------------
    Тасалбарын үнэ: ${BASE_TICKET_PRICE}
    Илүүдэл ачаа:   ${extraBaggageFee}
    VIP Лоунж:      ${loungeFee}
    Хөнгөлөлт:      ${discount}
    --------------------------------------------------
    НИЙТ ТӨЛӨХ:     ${finalFee}
    Төлсөн мөнгө:    ${paidAmount}
    Хариулт мөнгө:   ${change}
    ==================================================
         Нислэгт тавтай морилно уу! 🛫
    ==================================================`);
}



