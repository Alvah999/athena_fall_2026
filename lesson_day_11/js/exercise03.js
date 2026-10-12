cartPrices=[5000, 9500,2500,500,6500];
costumerName="Aka";
let isVIPMember=true;

let subtotal=0;

for(i=0; i<cartPrices.length;i++){
    subtotal+=cartPrices[i];
}

if(isVIPMember===true && subtotal>=100000){
    discount=subtotal*0.15;
    discountType="15%";
}else if(isVIPMember===true){
    discount=subtotal*0.10;
    discountType="10%";
}else{
    discount=0;
}



finalTotal=subtotal-discount;
console.log(`
========================================
       🛒 ONLINE SHOPPING CART
========================================
Хэрэглэгч:       ${costumerName}
Гишүүний төлөв:  VIP Member ⭐
Сагсан дахь бараа: ${cartPrices.length} ширхэг
----------------------------------------
Үндсэн дүн:       ${subtotal}₮
Хөнгөлөлт ${discountType}:  ${discount}₮
----------------------------------------
ЭЦСИЙН ТӨЛӨХ:   ${finalTotal}₮
========================================
     Худалдан авалсанд баярлалаа! 🙏
========================================`);
