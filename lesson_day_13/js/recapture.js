const APP_NAME = "Uzye Film";
console.log(APP_NAME);


let userScore = 90;
console.log(userScore);

userScore = 100;
console.log(userScore);


let UserAge = 16;
if(UserAge >= 8){
    console.log("Success");    
}else{
    console.log("Failed due to underage");
}

let cartTotal = 60000;
let isVIP = true;

if(cartTotal <= 50000 && isVIP===true){
    console.log("Free delivery ");
}else if(isVIP === true){
    let discount=0.10*cartTotal;
    cartTotal-=discount;
    console.log(cartTotal);
    
}else{
    console.log(cartTotal);
}


let viewerAge = 35;

if(viewerAge <6 || viewerAge >= 65){
    console.log("Free tickets");
}else{
    console.log("Ticket Price:", 30000);
    
}
