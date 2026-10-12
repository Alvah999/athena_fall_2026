const coffeeHouse = "Borgol";
let sales = [12000, 8500, 9800, 18000, 89000];
let totalSales = 0;
let largeOrders = 0;

for (i = 0; i < sales.length; i++) {
    totalSales += sales[i];
}

for (i =0; i < sales.length; i++) {
    if (sales[i] >+ 15000) {
        largeOrders += 1;
    }
}


console.log(totalSales);
    
console.log(largeOrders);

