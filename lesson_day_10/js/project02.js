const MOVIE_NAME = "Avatar 3";
const BASE_TICKET_PRICE = 15000;
let viewerName = "Temuulen";
let viewerAge = 15;
let ticketCount= 2;
let wantsCombo = true;
let paidAmount= 4000;

AGE_LIMIT= 13;

if(viewerAge<AGE_LIMIT){
    console.log(`${'❌ Уучлаарай,'} ${viewerName} ${'Avatar 3" кино нь 13+ насных тул үзэх боломжгүй.'}`);
}

subTotal=BASE_TICKET_PRICE*ticketCount;
if(viewerAge<18){
    discount=ticketCount*3000;
}
if(wantsCombo===true){
    comboPrice=10000;
}

finalTotal=(subTotal-discount)+comboPrice;
if(paidAmount>=finalTotal){
    let change=paidAmount-finalTotal;
    console.log(`
==================================
       🎬 UZYE CINEMA TICKET
==================================
Үзэгч:           ${viewerName} (${viewerAge})
Кино:            ${MOVIE_NAME}
Тасалбар:        ${ticketCount}${' ticket'}
----------------------------------
Тасалбарын дүн:  ${subTotal}${'₮'}
Насны хөнгөлөлт: ${discount}
Попкорн комбо:   ${comboPrice}
----------------------------------
НИЙТ ТӨЛӨХ:      ${finalTotal}
Өгсөн мөнгө:     ${paidAmount}
Хариулт мөнгө:   ${change}
==================================
      Сайхан кино үзээрэй! 🍿
==================================     
`);
}else{
    console.log(`❌ Алдаа: Мөнгө хүрэлцэхгүй байна. Нийт төлөх: ${finalTotal} Танд байгаа: ${paidAmount}`);
    
}
