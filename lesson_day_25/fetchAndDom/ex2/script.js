let books = document.getElementById("bookLists");

async function bookLists() {
    try {
        let response = await fetch("https://openlibrary.org/search.json?q=javascript");
        let data = await response.json();
        console.log(data);

        books.innerHTML = "";

        for (let book of data.docs) {
            let card = document.createElement("div");

            card.className = "card";
            card.innerHTML = `

<img src="https://covers.openlibrary.org/b/id/${book.cover_i}-M.jpg" alt="">
<h4>${book.title}</h4>
<p>${book.author_name}</p>
<p>${book.author_name.first_publish_year}</p>

            `;

            books.appendChild(card)
        }

    } catch (error) {
        console.log(error);

    }
}

bookLists();