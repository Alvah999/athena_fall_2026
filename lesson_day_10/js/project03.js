const MONTHLY_FEE = 120000;
let memberName = "ANAR";
let memeberAge = 11;
let isStudent = true;
let monthsCount = 3;
let needsPersonalTrainer = true;
let paidAmount = 3500000;

MIN_AGE = 14;
if (memeberAge < MIN_AGE) {
    console.log(`❌ Уучлаарай, Анар! Манай фитнесс клубийн насны доод хязгаар 14 юм.`);
}else{

subtotal = MONTHLY_FEE * monthsCount;
if (monthsCount >= 3) {
    discount = monthsCount * 20000;
} else if (isStudent === true) {
    discount = monthsCount * 10000;
}
if (needsPersonalTrainer === true) {
    trainerFee = 50000 * monthsCount;
}

finalTotal = (subtotal - discount) + trainerFee
if (paidAmount >= finalTotal) {
    let change = paidAmount - finalTotal
    console.log(`
==================================
      🏋️‍♂️ FITLIFE GYM CLUB
==================================
Гишүүн:          ${memberName}()${memeberAge}
Авсан хугацаа:   ${monthsCount}
Хувийн багш:     ${needsPersonalTrainer} (${'+'}${trainerFee}${'₮'})
----------------------------------
Үндсэн суман:    ${MONTHLY_FEE}
Хөнгөлөлт:       ${discount}${'₮'}
Багшийн төлбөр:  ${trainerFee}${'₮'}
----------------------------------
НИЙТ ТӨЛӨХ:      ${finalTotal}${'₮'}
Өгсөн мөнгө:     ${paidAmount}${'₮'}
Хариулт мөнгө:   ${change}${'₮'}
==================================
    Амжилттай бэлтгэл хийгээрэй! 💪
==================================`);

}else{
    console.log(`❌ Алдаа: Мөнгө хүрэлцэхгүй байна. Нийт төлөх: ${finalTotal} Танд байгаа: ${paidAmount}`);
    
}

}
