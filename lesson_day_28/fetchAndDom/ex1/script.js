let movies = document.getElementById("movieCards");

async function movieSite() {
    try {
        let response = await fetch("https://api.tvmaze.com/search/shows?q=batman");
        console.log(response);

        let data = await response.json();
        console.log(data);

        movies.innerHTML = "";

        for (let movie of data) {
            let card = document.createElement("div");
            card.className = "card"

            card.innerHTML = `

<img src="${movie.show.image.medium}" alt="${movie.show.name}">
<h4>${movie.show.name}</h4>
<p>${movie.show.genres}</p>

            `;
            movies.appendChild(card);
        }


    } catch (error) {
        console.log(error);

    }
}

movieSite();