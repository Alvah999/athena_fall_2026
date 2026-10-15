// ==============Level 1 syntax & basic parameters================

// 1
const sayHello = (name) => {
    console.log(`Hi, ${name}`);
}
sayHello("Kristy");


// 2
const checkAge = (age) => {
    if (age >= 18) {
        console.log(`Adult`);
    } else {
        console.log(`Underage`);

    }
}
checkAge(38);

// 3
const squareNumber = (num) => num * num
console.log(`Sqaure number is ${squareNumber(6)}`);

// 4
function calculateAge(yearBorn, yearNow) {
    return yearNow - yearBorn;
}
console.log(`You are ${calculateAge(2004, 2026)} years old.`);

// 5 
let answer = "";
const isiEven = (num) => {
    if (num % 2 === 0) {
        answer = "True, even number"
    } else {
        answer = "False, odd number"
    }
    return answer;
};
console.log(isiEven(49));


// ==============Level 2 conditions & arrow function================

// 1
const findMax = (a, b) => {
    if (a > b) {
        return a;
    } else {
        return b;
    }
}
console.log(findMax(7, 9));

// 2
const convertToUSD = (MNT) => {
    return MNT / 3400;
}
console.log(`Converted rate: ${convertToUSD(78000)}$`);

// 3
const getGrade = (score) => {
    if (score => 90) {
        return "A";
    } else if (score => 80) {
        return "B";
    } else if (score => 70) {
        return "C";
    } else {
        return "F";
    }
}
console.log(`Your grade is: "${getGrade(99)}"`);

// ==============Level 3 arrays, loops & advanced logic================

// 1
function sumArray(numbers) {
    let total = 0;
    for (let i = 0; i < numbers.length; i++) {

        total += numbers[i];
    }

    return total;

}
console.log(`Total is: ${sumArray(numbers = [3, 4, 5, 6, 23, 2, 55,])}`);

// 2
const findMinArray = (num) => {
    let min = [0];
    for (let i = 0; i < num.length; i++) {
        if (num[i] < num[i + 1]) {
            min = num[i];
        }
    }
    return min;
};
console.log(`Least number: ${findMinArray([4, 5, 2, 254, 5, 3])}`);

// 3
const filterPositiveNumbers = (nums) => {
    let evenNums = [];
    for (let i = 0; i < nums.length; i++) {
        if (nums[i] > 0) {
            evenNums.push(nums[i]);
        }
    }

    return evenNums;
}
console.log(`New Array: ${filterPositiveNumbers([-3, 3, 4, 5, 6, 3, 66, -4, -5, -9, 33, 5])}`);


// 4
const searchWord = (words, target) => {
    let matchedWords = [];
    for (let i = 0; i < words.length; i++) {
        for (let j = 0; j < target.length; j++) {
            if (words[i] === target[j]) {
                matchedWords.push(words[i]);

            }
        }

    }
    console.log(`${matchedWords}`);

    if (matchedWords.length > 0) {
        return "True";
    } else {
        return "False";
    }
};
console.log(`Search result: ${searchWord(["history", "ham", "cola", "compote"], ["cola", "compote"])}`);
