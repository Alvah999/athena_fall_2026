<<<<<<< HEAD
// 1. Array and counts
const countOccurances = (arr , target) => {
=======
// 1. Arrays & Counters
const countOccurances = (arr, target) => {
>>>>>>> 02743516bd9e0cc71d3bdd9a6ad9190f137058c9
    let count = 0;
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] === target) {
            count += 1;

        }
    }
    return count;
}
<<<<<<< HEAD
console.log(`Count Occurance: ${countOccurances(["a","b","x","d","d"], "d")}`);

// 2. Remove duplicates
const uniquevalues = (arr) => {
    let newArray = 0;
    
}
=======
console.log(`Count Occurance: ${countOccurances(["a", "b", "x", "d", "d"], "d")}`);

// 2.Nested Loops
const uniqueValuers = (arr) => {
    let newList = [];
    for (let i = 0; i < arr.length; i++) {
        let isduplicate = false;
        for (let j = 0; j < newList.length; j++) {
            if (arr[i] === newList[j])
                isduplicate = true;

        }
        if (isduplicate === false) {
            newList.push(arr[i]);

        }
    } return newList;
}
console.log(`New list : ${uniqueValuers([2, 34, 4, 45, 56, 6, 6, 5, 4])}`);
>>>>>>> 02743516bd9e0cc71d3bdd9a6ad9190f137058c9
