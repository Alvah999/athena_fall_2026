let users = document.getElementById("users");

async function activeUsers(params) {
    try {
        let response = await fetch("https://jsonplaceholder.typicode.com/users")
        let data = await response.json();
        console.log(data);

        for (let user of data) {
            let card = document.createElement("div");
            card.className = "card";

            card.innerHTML = ` 

<h3>${user.name}</h3>
<h3>${user.email}</h3>
<h3>${user.phone}</h3>
<h3>${user.company.name}</h3>
<h3>${user.website}</h3>
            `;
            users.appendChild(card);
        }

    } catch (error) {
        console.log(error);

    }

}
activeUsers();