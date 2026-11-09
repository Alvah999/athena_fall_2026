
// BORGOL - SAMPLE DRINK MENU

const drinks = [
  {
    id: 1,
    name: "Berry Bliss",
    category: "smoothie",
    description: "Mixed berries, banana and yogurt.",
    price: 12500,
    image: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=700&q=85"
  },
  {
    id: 2,
    name: "Green Glow",
    category: "juice",
    description: "Green apple, cucumber and lemon.",
    price: 11000,
    image: "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?auto=format&fit=crop&w=700&q=85"
  },
  {
    id: 3,
    name: "Mango Morning",
    category: "smoothie",
    description: "Mango, banana and oat milk.",
    price: 13500,
    image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=700&q=85"
  },
  {
    id: 4,
    name: "Fresh Orange",
    category: "juice",
    description: "Freshly squeezed oranges.",
    price: 9500,
    image: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=700&q=85"
  },
  {
    id: 5,
    name: "Matcha Cloud",
    category: "other",
    description: "Matcha with creamy oat milk.",
    price: 14000,
    image: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=700&q=85"
  },
  {
    id: 6,
    name: "Strawberry Dream",
    category: "smoothie",
    description: "Strawberries, banana and milk.",
    price: 12500,
    image: "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=700&q=85"
  }
];

const productGrid = document.getElementById("productGrid");
const filterButtons = document.querySelectorAll(".filter-btn");
const menuToggle = document.getElementById("menuToggle");
const navigation = document.getElementById("navigation");

// RENDER DRINKS
function renderDrinks(drinkList) {
  productGrid.replaceChildren();

  drinkList.forEach(drink => {
    const card = document.createElement("article");
    card.className = "product-card";

    const image = document.createElement("img");
    image.src = drink.image;
    image.alt = drink.name;
    image.loading = "lazy";

    const info = document.createElement("div");
    info.className = "product-info";

    const title = document.createElement("h3");
    title.textContent = drink.name;

    const description = document.createElement("p");
    description.textContent = drink.description;

    const price = document.createElement("span");
    price.className = "price";
    price.textContent = drink.price.toLocaleString("en-US") + " MNT";

    info.append(title, description, price);
    card.append(image, info);
    productGrid.appendChild(card);
  });
}

// CATEGORY FILTER
filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    filterButtons.forEach(btn => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    const category = button.dataset.category;

    const filteredDrinks = category === "all"
      ? drinks
      : drinks.filter(drink => drink.category === category);

    renderDrinks(filteredDrinks);
  });
});

// MOBILE MENU
menuToggle.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navigation.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navigation.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// INITIAL LOAD
renderDrinks(drinks);
