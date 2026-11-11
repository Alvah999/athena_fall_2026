
// ==========================================
// DICTIONARY APP — STUDENT STARTER
// ==========================================

const API = "https://api.dictionaryapi.dev/api/v2/entries/en/";

const form = document.getElementById("searchForm");
const input = document.getElementById("wordInput");
const result = document.getElementById("result");
const statusEl = document.getElementById("status");

// TODO 1: Fetch word information
// 1. Create an async function named getWord
// 2. Use fetch(API + word)
// 3. Check response.ok
// 4. Convert response to JSON
// 5. Return the first result
async function getWord(word) {
    try {
        let response = await fetch(API + word);

        if (!response.ok) {
            throw new Error("word not found!");

        }
        let data = await response.json();
        return data[0];
    } catch (error) {
        console.log(error);
        throw error;

    }


}


// TODO 2: Display word information
// 1. Get data.word
// 2. Get data.phonetic
// 3. Get data.meanings[0].partOfSpeech
// 4. Get data.meanings[0].definitions[0].definition
// 5. Display everything inside result

function renderWord(data) {
    const word = data.word;
    const phonetic = data.phonetic;
    const meaning = data.meanings[0].partOfSpeech;
    const definition = data.meanings[0].definitions[0].definition;
    result.innerHTML = `
  <h2>${word}</h2>
  <p>${phonetic}</p>
  <p>${meaning}</p>
  <p>${definition}</p>
`;
}

// TODO 3: Connect everything
// 1. Display "Loading..."
// 2. Call getWord(word) with await
// 3. Call renderWord(data)
// 4. Clear loading message
// 5. Handle errors with try/catch

async function searchWord(word) {
    statusEl.textContent = "Loading...";

    try {
        const data = await getWord(word);
        renderWord(data);
        statusEl.textContent = "";
    } catch (error) {
        statusEl.textContent = "Error:" + error.message;

    }
}

// TODO 4: Form event listener
// 1. Listen for submit
// 2. Prevent page refresh
// 3. Trim input value
// 4. Call searchWord(word)

form.addEventListener("submit", function (event) {
    event.preventDefault();
    const word = input.value.trim();
    if (word) {
        searchWord(word);
    }
});
