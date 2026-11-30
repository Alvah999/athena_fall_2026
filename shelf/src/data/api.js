const API_URL = "https://dummyjson.com/products";

export async function getProducts(query) {

    const url = query ? `${API_URL}/search?q=${query}&limit=24` : `${API_URL}?limit=24`;
    const response = await fetch(url);
    const data = await response.json();
    return data.products;
}

export async function getCategories(){
    const response = await fetch(`${API_URL}/categories`)
    return response.json();
}

export async function getProductsByCategory(slug) {
    const response = await fetch(`${API_URL}/category/${slug}`);
    const data = await response.json();
    return data.products;
}

export async function getProduct(id) {
    const response = await fetch(`${API_URL}/${id}`)
    if(!response.ok) return null;
    return response.json();
}

