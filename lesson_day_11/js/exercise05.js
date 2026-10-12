let mames=["jo", "ko","po","lo"];
let grades=[90,89,87,79,100];
let average=0;
let passed=0;
let failed=0;
let highest=grades[0];
let lowest=grades[0];
let total=0;

for (i=0; i<grades.length;i++){
     total += grades[i];
    average=total/grades.length;

    if(grades[i]>highest){
        highest=grades[i];
    }
    if(grades[i]<lowest){
        lowest=grades[i];
    }

    if(grades[i]>=60){
        passed+=1;
    }else {
        failed+=1;
    }
} 

console.log(`${total},${average},${highest},${lowest}`);
console.log(failed,passed);



