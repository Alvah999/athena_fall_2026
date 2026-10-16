/* 
// 1
const calculateCart = (prices, hasDiscsountCard) => {
    let total = 0;
    let discount = 0;
    let subtotal = 0;
    for(let i = 0; i < prices.length; i++){
        total += prices[i];
        if(total >= 50000 & hasDiscsountCard === true){
            discount = total * 0.10;
        
        }subtotal = total - discount;
    }
    return subtotal;
}
console.log(`
    Total: ${calculateCart([12000, 45000, 8000, 25000], true)}`);


// 2
const QuizScores = (scores) => {
    let passedCount = 0;
    let maxScore = scores[0];
    for(let i = 0; i < scores.length; i++){

    
        if(scores[i] > maxScore){
            maxScore = scores[i];
        }

        if(scores[i] >= 60){
            passedCount += 1;
        }
        
    }
    return {
        passedCount, maxScore};
};
const result = QuizScores([45,82,90,43,54,63,56,96]);
console.log(`
    Highest Score:${result.maxScore} 
    Passed students:${result.passedCount}`);


// 3
const orderCoffee = (coffeeType, size, extraSyrop) => {
    let coffeePrice = 0;
    let sizePrice = 0;
    let extraPrice = 0;
    let total = 0;
    if(coffeeType === "Orange Espresso") {
        coffeePrice = 15000;
    }else if(coffeeType === "Latte"){
        coffeePrice = 12000;
    }
    if (size === "L"){
        sizePrice += 4000;
    }
    if (size === "S" || "M"){
        sizePrice += 2000;
    }
    if (extraSyrop === true){
        extraPrice += 1500;
    }
    total = coffeePrice + sizePrice + extraPrice;
    console.log(`
    ===============Borgol Cafe==============
    Order name: ${coffeeType}
    Size: ${size}
    Extra: ${extraSyrop ? "Yes" : "No"}
    ========================================
    Order price: ${coffeePrice}
    Size price:${sizePrice}
    Extra: ${extraPrice}
    ========================================
    Order price: ${total} MNT
    ========================================
             Thanks see you soon!
    ========================================`);

    return total;
}; 


orderCoffee("Orange Espresso", "L", true)    


// 4
const calculateGroupCinema = (viewerAges, basePrice) => {
    let total = 0;
    let discount = 0; 
    for (let i = 0; i < viewerAges.length; i++) {
        if (viewerAges[i] < 10 || viewerAges[i] >= 60) {
            basePrice = 0;
        } else if (viewerAges[i] < 18) {
            basePrice -= 5000;
        } else {
            basePrice = 15000;
        }
         total = basePrice + total;
        
    }
    if (viewerAges.length >= 4) {
            discount = total * 0.10;
        }
       

    return total-discount;
}
console.log(`Total: ${calculateGroupCinema([12, 34, 67, 32], 15000)}`);



// 5
const analyzeClassPerformance = (names, scores) => {
    let highestScore = 0;
    let total = 0;
    let passedCount = 0;

    for (let i = 0; i < scores.length; i++){
        total += scores[i];
        average = total / scores.length;
        
        if(scores[i] >= 60){
            passedCount++;
        }else{
            passedCount--;
        };

        if(scores[i] < 60){
            console.log(`Name: ${names} - Failed`);
        }
            

        if(scores[i] > highestScore){
            highestScore = scores[i];
        };
        
    };
    average = total / scores.length;
    return {
        highestScore,average,passedCount
    }

};

const names = ["Bat", "Tab", "Bill", "Libo"];
const scores = [99, 60, 100, 76];

const result = (analyzeClassPerformance(names, scores));


console.log(`
========== CLASS PERFORMANCE ==========
Average Score:       ${result.average}
Highest Score:       ${result.highestScore}
Top Student:         ${result.highestStudent}
Students Passed:     ${result.passedCount}
Students Failed:     ${result.failedCount}
=======================================
`);

*/

// 6
const repairShop = (carOwners, carModels, repairCosts) => {
    let total = 0;
    let isExpensive = ""
    let mostCosty = 0;
    let average = 0;
    let categoryCount = 0;
    for (let i = 0; i < repairCosts.length; i++) {
        total += repairCosts[i];

        if (repairCosts >= 300000) {
            isExpensive === true;
        } else {
            isExpensive === false;
        }

        if (repairCosts[i] > mostCosty) {
            mostCosty = repairCosts[i];
        }
    }

    if (isExpensive === true) {
        categoryCount++;
    }

    average = total / repairCosts.length;

    return {
        average,
        total,
        categoryCount,
        isExpensive: isExpensive ? "Yes" : "No",
        mostCosty
    };


};
const carOwners = ["Bat", "Anu", "Temuulen", "Khulan", "Enerel"];
const carModels = [
    "Toyota Prius",
    "Honda Fit",
    "Lexus RX",
    "Toyota Aqua",
    "Land Cruiser"
];
const repairCosts = [150000, 80000, 450000, 60000, 700000];

const result = repairShop(carOwners, carModels, repairCosts);
console.log(result);


console.log(`
Average: ${result.average}
Total: ${result.total}
Category count: ${result.categoryCount}
Expensive repair: ${result.isExpensive}
Most costly: ${result.mostCosty}
`);

