// 1. Arrays & Counters
const countOccurances = (arr, target) => {
    let count = 0;
    for (let i = 0; i < arr.length; i++) {
        if (arr[i] === target) {
            count += 1;

        }
    }
    return count;
}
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
