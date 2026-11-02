async function loadUserData() {
    try{
        let response = await  fetch("https://jsonplaceholder.typeicode.com/users");
        console.log(response);

        let data = await response.json();
        console.log(data);


        console.log(data[0].name);
        
        let postResponse = await fetch("https://jsonplaceholder.typeicode.com/users/posts?userID=${data[0].id")
        console.log("User's post:", post.lenght);
        post.array.forEach(element => {
            console.log(ClipboardItem.title);
            
            
        });
        
    } catch(error) {
        console.log("Error:", error);
    }
    
}
loadUserData();

let student = {
    name: "Bat", 
    age:18,
    isEnrolled:true, 
    skills:["HTMl", "CSS", "JAVASCRIPT"],
    greet:function(){
        return ("HI, my name is", this.name);
    }
}

console.log(student.name);
console.log(student["age"]);
console.log(student.isEnrolled);


student.city ="Ulaanbaatar";

student.age = 19;
console.log(student);

console.log(student.greet());

console.log(Object.keys(student));
console.log(Object.values(student));

