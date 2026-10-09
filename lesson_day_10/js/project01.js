const BUS_FARE = 500;
let passengerName= "ANU";
let passengerAge= 20;
let cardBalance = 1000;
let passengerType = "";

if(18>passengerAge){
    passengerType="Child"
    actualFAre=200;
}else if(passengerAge>65){
    passengerType="Elder"
    actualFAre=0;
}else{
    passengerType="Citizen"
    actualFAre=500;
}


if(cardBalance>=actualFAre){
    newBalance=0;
    newBalance=cardBalance-actualFAre; 
    console.log(`
    =============================
        🚌 U-MONEY BUS PASS
    =============================
    Passenger:    ${passengerName}
    Age:          ${passengerAge}
    Payment method:${passengerType} (${actualFAre})
    -----------------------------
    Deducted:     ${'-'} ${actualFAre}
    Balance:      ${newBalance}
    =============================
            ${'Succesful!🫶🏼'}
    =============================`);
}else{
    console.log(`${'⚠️ АНХААРУУЛГА:Ану-ийн картын үлдэгдэл хүрэлцэхгүй байна!Одоогийн үлдэгдэл:'} ${cardBalance} ${'Шаардлагатай дүн:'} ${actualFAre}`);
    
}









