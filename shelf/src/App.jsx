import {useEffect, useState} from "react";
import "./App.css";
import Header from "./components/Header";
import {Routes, Route, Link} from "react-router"
import ShopPage from "./pages/ShopPage";
import ProductPage from "./pages/ProductPage";
import WishListPage from "./pages/WishListPage";


function App() {
  const [wishList, setWhishList] = useState([]);
  const [cart, setCart] = useState([]);
  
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

  return (
    <div>
      <Header whishListCount={wishList.length} cartCount={cart.length}/>
      <main className="mx-auto max-w-6xl px-6">
        <Routes>

          <Route path='/' element={<ShopPage wishList={wishList} cart={cart} onToggleWish={ToggleWish} onAddToCart={addToCart}/> } />

          <Route path='/product/:id' element={<ProductPage wishList={wishList} cart={cart} onToggleWish={ToggleWish} onAddToCart={addToCart}/> } />

          <Route path='/wishList' element={<WishListPage wishList={wishList} cart={cart} onToggleWish={ToggleWish} onAddToCart={addToCart}/> } />

        </Routes>
      </main>
    </div>
  );
}

export default App;
