//  5.2
 let colors = ["red", "blue", "green", "yellow", "orange", "purple"];
 localStorage.setItem("myColors", JSON.stringify(colors));
 console.log("Colors saved to localStorage:", colors); 

//  5.3
let savedColors = JSON.parse(localStorage.getItem("myColors"));
savedColors.push("Indigo");
console.log("Updated colors:", savedColors);