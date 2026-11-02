async function getJoke() {
    try{
        console.log(("Searching for joke..."));

        // 1.API ruu hvselt yvuulah
        let response = await fetch("https://api.chucknorris.io/jokes/random");

        // 2.Irsen hariugaa Json format ruu hurvuuleh
        let data = await response.json();

        console.log("Joke:", data.value);
        
        
    } catch (error){
        console.log("Failed");
        
    }
    
}
getJoke();