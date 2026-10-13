// 1
let score = [85, 92, 67, 78, 95, 88, 59, 73, 90, 62];

let excellent = 0;
let good = 0;
let passed = 0;
let failed = 0;

for( let i = 0; i <= score.length; i++){
    if(score[i] >= 90){
        excellent += 1;
    }else if (score[i] >= 80){
        good += 1;
    }else if (score[i] >= 70){
        passed += 1;
    }else{
        failed += 1;
    }
} console.log(`Excellent:${excellent}`);
console.log(`Good:${good}`);
console.log(`Passed:${passed}`);
console.log(`Failed:${failed}`);


// 2
let orginalWords = ["Javascript", "Python", "React", "NodeJS"];
let reverseWords = []; 

for(let i = orginalWords.length-1; i >= 0; i--){
    reverseWords.push(orginalWords[i]);
}console.log(`${reverseWords}`);



// 3
let orderStatuses = ["delivered", "pending", "shipped", "pending", "canceled", "pending"];

for (let i = 0; i <=orderStatuses.length; i++){
    if (orderStatuses[i] === "pending"){
        console.log(`Pending: order number ${[i]}`);
    }
}

// 4
let votes = ["yes", "no", "yes", "yes", "no", "abstain", "yes", "no", "yes"];
let target = "yes";
let count = 0;

for(let i = 0; i <= votes.length; i++){
    if(votes[i] === target){
        count += 1;
    }
}console.log("yes counts:",count);


// 5
let numbers = [10, 25, 30, 45, 50, 65, 70];
let evenIndexSum = 0;

for (let i = 0; i <= numbers.length; i++){
    if(i % 2 === 0){
        evenIndexSum += numbers[i];
    }
}
console.log("Sum of even indexes:",evenIndexSum);



