function calculateSubtotal(prices) {
    let total = 0;
    for (i = 0; i < prices.length; i++) {
        total+=prices[i];
        
    }
    return total;
}
const cartPrices = [5000, 9600, 25400, 9500];
let subtotal = calculateSubtotal(cartPrices);
console.log(subtotal);

