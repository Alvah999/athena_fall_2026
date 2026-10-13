// Array-massive

let fruits=["mango","grape", "plum"];
console.log(`All fruits: ${fruits}`);
console.log("All fruits types:", fruits.length);

console.log(fruits[0]);
console.log(`${fruits[1]}`);
console.log(`Last item: ${fruits[fruits.length-1]}`);
// last item

fruits[1] = "avacoda";
console.log(fruits[1]);

let colors= ["red","Green"];
colors.push("orange");
console.log(`${colors}`);

colors.pop();
console.log(`${colors}`);


let items = ["flour", "rice","sugar","tea"];



// Loops - Davtalt

for(let i=1; i <= 10; i++){
    console.log(i);
}

for(let i=1; i<=5; i++){
    console.log(`Product: ${i}`);
    
}
total = 0;
let cartPrice=[8000,9800,9809987,88384849];
for(let i= 0; i < cartPrice.length; i++) {
    
    console.log(`${i}-th item: ${cartPrice[i]}`);
    total +=cartPrice[i];
}
console.log("Subtotal",total);


for (let i=0; i<=10; i++){
    if(i % 2 === 1){
        console.log(i);
    }
}


let number = 3;
for(let i = 1; i <= 10; i++){
    let result = number * i;
    console.log(`${number} * ${i} = ${result}`)
}



