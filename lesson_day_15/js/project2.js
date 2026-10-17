// 1
/* const personalBudget = (expense) => {
    let total = 0;
    let overBudget = "";
    let budget = 150000;
    for(let i = 0; i < expense.length; i++){
        total += expense[i];

        if(expense[i] >= budget){
            overBudget = true;
        }else {
            overBudget = false;
        };

        remainingBalance = budget - total;
    }  average = total/expense.length;
    return{total,
        remainingBalance,
        average,
        status: overBudget ? "yes" : "no",
   
    };

};
console.log(personalBudget([25000,7000,8900]));


// 2
function analyzeShopping(productNames, productPrices) {
    let highest = 0;
    let productCount = 0;
    let total = 0;
    for (let i = 0; i < productPrices.length; i++) {
        total += productPrices[i];
        if (productPrices[i] > highest) {
            highest = productPrices[i];

        }

        if (productPrices[i] > 50000) {
            productCount++;
        }
    }
    return {
        total,
        highest,
        productCount,
    }
}
console.log(analyzeShopping(["ham", "Broccoli", "Meat", "Flour"], [23000, 15000, 69000, 20000]));

// 3.
const orderCoffee = (coffeeType, size, extraSyrop) => {
    let priceCoffee = 0;
    let priceSize = 0;
    let priceExtraSyrop = 0;
    let total = 0;
    if (coffeeType === "latte") {
        priceCoffee = 12000;
    } else if (coffeeType === "espresso") {
        priceCoffee = 8000;
    };

    if (size === "M" || "S") {
        priceSize = 2000;
    } else if (size === "L") {
        priceSize = 4000;
    };

    if (extraSyrop === "yes") {
        priceExtraSyrop = 1500;
    } else {
        priceExtraSyrop = 0;
    };

    total = priceCoffee + priceExtraSyrop + priceSize;

    return {
        priceCoffee,
        priceExtraSyrop,
        priceSize,
        total
    };
};
console.log(orderCoffee("latte", "M", "yes"));
*/

//  4
const classAnalyze = (names, grades) => {
    let passed = 0;
    let failed = 0;
    let average = 0;
    let bestScore = 0;
    let total = 0;
    let bestStudents = [];
    for (let i = 0; i < grades.length; i++) {
        total += grades[i];

        if (grades[i] >= 60) {
            passed++;
        } else {
            failed++;
        };

        if (grades[i] > bestScore) {
            bestScore = grades[i];
            bestStudents = [names[i]];
            }else if(grades[i] === bestScore){
                bestStudents.push(names[i]);          
        };
    };
    average = total / grades.length;
    return {
    average,
    total,
    bestStudents,
    bestScore,
    failed,
    passed
};

};
const names = ["bataa", "boldoo", "egelee", "murun", "ebo"];
const grades = [78, 56, 35, 78, 35];

const result =(classAnalyze(names, grades));

console.log(result);

