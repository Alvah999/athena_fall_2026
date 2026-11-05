// 1.1
async function infoRequest() {
    try {
        console.log("Searching for info...");

        let response = await fetch("https://jsonplaceholder.typicode.com/users/1");
        let data = await response.json();
        console.log("Info:", data.name, data.phone);


    } catch (error) {
        console.log("Error:", error);

    }
}

infoRequest();

// 1.2
async function post(params) {
    try {
        console.log("Downloading post:...");
        let response1 = await fetch("https://jsonplaceholder.typicode.com/posts/5")
        let data1 = await response1.json();
        console.log("Post:", data1);


    } catch (error) {
        console.log(error);

    }

}

post();

/* 1.3
async function tryCatch(params) {
    try {
        let response2 = await fetch("https://jsonplaceholder.typicode.com/wrong-url")
        if (!response2.ok) {
            throw new Error(response2.status)
        }
        let data2 = await response2.json();
        console.log(data2);

    } catch (error) {
        console.log(error);

    }

} 

tryCatch();*/

// 2.1
async function usersEach(params) {
    try {
        console.log("Getting the users...");
        let response3 = await fetch("https://jsonplaceholder.typicode.com/users")
        if (!response3.ok) {
            throw new Error(response3.status)
        }
        let data3 = await response3.json();

        data3.forEach((user) => {
            console.log(user.name);
            console.log(user.phone);
        });

    } catch (error) {
        console.log(error);

    }
}
usersEach();

// 2.2
async function postMassive(params) {
    try{
            let response4 = await fetch("https://jsonplaceholder.typicode.com/posts")
    let data4 = await response4.json();
    let list = [];
    for(let post of data4){
        
        if(post.userId === 3){
            list.push(post)
        }
        console.log(list);       
    }
    }catch(error){
        console.log(error);
    }
}
postMassive();

// 2.3
async function list(params) {
    try{
        let response5 = await fetch("https://jsonplaceholder.typicode.com/todos")
        let data5 = await response5.json();

        let count = "";

        for(let doneJobs of data5){
            if(doneJobs.completed === false){
                count++;
            }
            console.log(count);
            
        }
    }catch(error){
        console.log(error);
        
    }
    
}

list();

// 3.1 
async function postCount(params) {
    try{
        let response6 = await fetch("https://jsonplaceholder.typicode.com/users/2")
        let data6 = await response6.json();
        let response7 = await fetch("https://jsonplaceholder.typicode.com/posts?userId=2")
        let data7 = await response7.json();

        console.log(data6.length, data7.length, );
        
    }catch(error){
        console.log(error);
        
    }
    
}

postCount();

// 3.2
async function longName(params) {
    try{
        let response8 = await fetch("https://jsonplaceholder.typicode.com/posts")
        let data8 = await response8.json();
         for(let long of data8){
            if(long.title.length > 78) {
                console.log(long.title);
                
            }        
         }
    }catch(error){
        console.log(error);
        
    }
    
}

longName();

// 3.3
async function searchPost(keyword) {
    let response9 = await fetch("https://jsonplaceholder.typicode.com/posts")
    let data9 = await response9.json();

        for(let post of data9){
            if(post.title.includes(keyword)){
                console.log(post.title);  
            }
        
    }
    
}

searchPost("quas");