// 1. Array and counts
const countOccurances = (arr , target) => {
    let count = 0;
    for(let i = 0; i < arr.length; i++){
        if(arr[i]===target){
            count += 1;
            
        }
    }
    return count;
}
console.log(`Count Occurance: ${countOccurances(["a","b","x","d","d"], "d")}`);

// 2. Remove duplicates
const uniquevalues = (arr) => {
    let newArray = 0;
    
}