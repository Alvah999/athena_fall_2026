// 1.1 create object
let myProfile = {
    name:"Aka",
    age:22,
    profession:"developer",
    isStudent:true
}
console.log(myProfile.name, myProfile.age);


// 1.2 add value to object
let car ={
    brand: "tesla",
    model:"roadster",
    year:2026
}
car.color = "black";
car.year = 2027;

console.log(car);


// 1.3 method
let calculator = {
    a:10,
    b:5,
    sum: function(){
        console.log(this.a+this.b);
        
    }
};
calculator.sum();

// 2.1
async function userID() {
    try{
        let response = await fetch("https://jsonplaceholder.typicode.com/users");
        

        response.arrayBuffer.array.forEach(element => {
            console.log(Clipboard.response);
            
        });
        
        
    }catch(error){
        console.log("Error;", error);
        
    }
}