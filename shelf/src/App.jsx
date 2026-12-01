import { useState } from "react";
import "./App.css";
import Header from "./components/Header";
import { Routes, Route } from "react-router";
import ShopPage from "./pages/ShopPage";
import ProductPage from "./pages/ProductPage";
import WishListPage from "./pages/WishListPage";
import { CartPage } from "./pages/CartPage";

function App() {
  const [wishList, setWishList] = useState([]);
  const [cart, setCart] = useState([]);

  function ToggleWish(product) {
    if (wishList.some((p) => p.id === product.id)) {
      setWishList(wishList.filter((p) => p.id !== product.id));
    } else {
      setWishList([...wishList, product]);
    }
  }

  function addToCart(product) {
    if (cart.some((p) => p.id === product.id)) return;
    setCart([...cart, { ...product, qty: 1 }]);
  }

  function increaseQty(id) {
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, qty: item.qty + 1 } : item,
      ),
    );
  }

  function decreaseQty(id) {
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, qty: Math.max(1, item.qty - 1) } : item,
      ),
    );
  }

  function removeFromCart(id) {
    setCart(cart.filter((item) => item.id !== id));
  }

  function clearCart() {
    setCart([]);
  }

  return (
    <div>
      <Header whishListCount={wishList.length} cartCount={cart.length} />

      <main className="mx-auto max-w-6xl px-6">
        <Routes>
          <Route
            path="/"
            element={
              <ShopPage
                wishList={wishList}
                cart={cart}
                onToggleWish={ToggleWish}
                onAddToCart={addToCart}
              />
            }
          />

          <Route
            path="/product/:id"
            element={
              <ProductPage
                wishList={wishList}
                cart={cart}
                onToggleWish={ToggleWish}
                onAddToCart={addToCart}
              />
            }
          />

          <Route
            path="/wishList"
            element={
              <WishListPage
                wishList={wishList}
                cart={cart}
                onToggleWish={ToggleWish}
                onAddToCart={addToCart}
              />
            }
          />

          <Route
            path="/cart"
            element={
              <CartPage
                cart={cart}
                onIncrease={increaseQty}
                onDecrease={decreaseQty}
                onRemove={removeFromCart}
                onClearCart={clearCart}
              />
            }
          />

          <Route
            path="/thank-you"
            element={
              <h2 className="py-20 text-center font-display text-3xl font-bold">
                Thank you for your order!!!
              </h2>
            }
          />

        </Routes>
      </main>
    </div>
  );
}

export default App;
