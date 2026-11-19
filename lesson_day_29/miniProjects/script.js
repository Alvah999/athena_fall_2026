const btn = document.getElementById("btn");
const cat = document.getElementById("cat");
const status = document.getElementById("status");
const personality = document.getElementById("personality");
const catName = document.getElementById("cat-name");
const crimeEl = document.getElementById("crime");

const personalities = [
    "CEO of Napping 😴",
    "Professional Food Thief 🍗",
    "Wanted in 12 Countries 🚨",
    "Secretly Planning World Domination 😈",
    "Certified Drama Queen 👑"
];

const catNames = [
    "Sir Meowington",
    "Princess Chaos",
    "Captain Biscuit",
    "Lord Fluff",
    "Agent Whiskers",
    "Chairman Meow"
];

const crimes = [
    "Stole 200 chicken nuggets 🍗",
    "Committed tax fraud 💸",
    "Destroyed the neighbor's couch 🛋️",
    "Started an illegal tuna empire 🐟",
    "Attacked the vacuum cleaner 🧹"
];

async function getCat() {
    // 1. Fetch the API
    // 2. Convert response to JSON
    // 3. Get the image URL from data[0].url
    // 4. Change cat.src
    // 5. Handle errors with try/catch
    try{
        const response = await fetch("https://api.thecatapi.com/v1/images/search?size=small");
        const cats = await response.json();

        cat.src = cats[0].url;
        getPersonality();
        getCatName();
        getCrime();

    }catch(error){
        console.log(error);   
    }
}

function getPersonality(){
    let random = Math.floor(Math.random() * personalities.length);
    personality.textContent = personalities[random];

}


function getCatName() {
    // TODO 1: Generate a random index
    // Hint: Math.floor(Math.random() * catNames.length)
    let randomName = Math.floor(Math.random() * catNames.length);

    // TODO 2: Use the index to get a name from catNames
    catName.textContent = catNames[randomName];

    // TODO 3: Display the name using catName.textContent
}

function getCrime() {
    // TODO 1: Generate random index
    let randomCrime = Math.floor(Math.random() * crimes.length);
    // TODO 2: Select crime from array
    crimeEl.textContent = crimes[randomCrime];
    // TODO 3: Display it in crimeEl
}

// 6. Add button click event
btn.addEventListener("click", (getCat));

getCat();


