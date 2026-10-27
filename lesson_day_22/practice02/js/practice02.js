let counterText = document.getElementById("counterText");

let visits = localStorage.getItem("visitCounts");

if(visits === null){
    visits = 0;
}else{
    visits = Number(visits);
}

visits += 1;

localStorage.setItem("visitCounts", visits);

counterText.textContent = ` You have visited this page for  ${visits} times.`