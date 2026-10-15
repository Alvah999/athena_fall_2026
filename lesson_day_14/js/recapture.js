let fruitPrices = [3000, 5000, 2000, 6000, 4000];
let fruits = ["apple", "banana", "grape", "orange", "kiwi"];

console.log(`First fruit: ${fruits[0]}`);
console.log(`Fruit types count: ${fruits.length}`);

console.log("--- Fruit list ---");
for (let i = 0; i < fruits.length; i++) {
    console.log(`${i + 1}-р жимс: ${fruits[i]}`);
}

let totalPrice = 0;
for (let i = 0; i < fruitPrices.length; i++) {
    // totalPrice = totalPrice + fruitPrices[i];
    totalPrice += fruitPrices[i];
}
console.log(`Нийт жимсний үнэ: ${totalPrice}`);

let scores = [75, 92, 60, 88, 95, 45, 82];
let highScoresCount = 0;

for (let i = 0; i < scores.length; i++) {
    if (scores[i] >= 80) {
        // highScoresCount = highScoresCount + 1;
        highScoresCount++;
        console.log(`Өндөр оноо олдлоо: ${scores[i]}`);
    }
}

console.log(`Нийт 80-аас дээш авсан хүний тоо: ${highScoresCount}`);