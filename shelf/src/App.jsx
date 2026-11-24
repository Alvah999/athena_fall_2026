import { useEffect, useState } from "react";
import "./App.css";
import Header from "./components/Header";
import ProductCard from "./components/ProductCard";
import { getCategories, getProducts, getProductsByCategory } from "./data/api";
import { CategoryFilter } from "./components/CategoryFilter";
import SearchBar from "./components/SearchBar";

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wishList, setWhishList] = useState([]);
  const [cart, setCart] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("all");


  useEffect(() => {
    async function loadData() {
      const result = await getProducts("");
      setProducts(result);
      setLoading(false);
    }
    loadData();
    getCategories().then(setCategories)
  }, []); //dependency array

  function ToggleWish(product){
    if(wishList.some((p) => p.id === product.id)){
      setWhishList(wishList.filter((p) => p.id !== product.id))
    } else {
      setWhishList([...wishList, product]);
    }
  }

  function addToCart(product){
    if(cart.some((p) => p.id === product.id)) return
    setCart([...cart, product]);
  }

  async function handleCategory(slug) {
    setCategory(slug);
    setLoading(true);
    const result = slug === "all" ? await getProducts("") : await getProductsByCategory(slug);
    setProducts(result);
    setLoading(false);
  }

  async function handleSearch(query) {
    setCategory("all");
    setLoading(true);
    const result = await getProducts(query);
    setProducts(result);
    setLoading(false);
  }

  return (
    <div>
      <Header whishListCount={wishList.length} cartCount={cart.length}/>
      <main className="mx-auto max-w-6xl px-6">
        <SearchBar onSearch={handleSearch}/>
        <CategoryFilter categories={categories} active={category} onSelect={handleCategory}/>
        {/* Conditional Rendering */}
        {loading && <p className="py-20 text-center text-muted">Loading...</p>}

        {!loading && products.length === 0 && (
          <p className="py-20 text-center text-muted">Loading...</p>
        )}
        {!loading && (
          <div className="mt-6 grid grid-cols-4 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (

              <ProductCard 
              product={product} 
              key={product.id} 
              isWished={wishList.some((p) => p.id === product.id)}
              inCart={cart.some((p)=> p.id === product.id)}
              onAddToCart={addToCart}
              onToggleWish={ToggleWish}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
