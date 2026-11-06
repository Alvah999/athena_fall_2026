let container = document.getElementById("productContainers");

async function fetchProducts() {
    try {
        let response = await fetch("https://fakestoreapi.com/products");
        console.log(response);


        let data = await response.json();
        console.log(data);



        container.innerHTML = "";

        for (let product of data) {
            let card = document.createElement("div");
            card.className = "card";

            card.innerHTML = `
            <img src="${product.image}" alt="${product.title}">
        <h4>${product.title.slice(0, 30)}...</h4>
        <p>${product.price}</p>
        `;

            container.appendChild(card);
        }
    } catch (error) {
        console.log(`Error while downloading item info: ${error}`);
        container.innerHTML = `<p> Error occured. Retry again.<p>`;

    }

}

fetchProducts();