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

// 2.2 
let book = {
    title:"Boook",
    author:"Brook",
    pageNum: 349
}

console.log(Object.keys(book));Object.keys(book)
 

// 2.3 nested object
let user = {
    names:"Heasoo",
    address: {
        city:"water7",
        street:"16th",
    },
}

console.log(user.address.city);


// 2.4 for...in
let product = {
    namePro: "musk",
    price: 290000,
    quantity: 29000,
    categoty: "dairy",
};

for(let key in product){
    console.log(key, "+", product[key]);
}

// 3.1 array of object + for...of
let student = [
    student1 = {
        name: "bla1",
        score: 79,
    },
    student2 = {
        name: "bla2",
        score: 80,
    },
    student3 = {
        name: "bla3",
        score: 89,
    }
]

for(let bl of student){
    console.log(bl);
}

// 3.2 for...of & .push
let list = [];
for (let bl of student){
    
    if(bl.score >= 80){
        
        list.push(bl.name,  bl.score)
       
    }
};
 console.log(list);



//  3.3 for...of loop
let carts = [
    cart1 = {
        namee: "lplp1",
        pricee: 3,
        quantities: 3,
    },
    cart2 = {
        namee: "lplp2",
        pricee: 3,
        quantities: 3,
    },
    cart3 = {
        namee: "lplp3",
        pricee: 3,
        quantities: 3,
    },
    cart4 = {
        namee: "lplp4",
        pricee: 3,
        quantities: 3,
    },
]
let total = 0;
for(let cartyy of carts){
    total += cartyy.pricee * cartyy.quantities;
}

console.log(total);
