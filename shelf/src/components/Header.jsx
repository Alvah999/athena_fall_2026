function Header({ whishListCount, cartCount }) {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 pt-10 pb-6 ">
      <h1 className="font-display text-4xl font-bold">Shelf</h1>
      <nav className="flex gap-6 font-semibold text-muted">
            <span className="text-ink ">Shop</span>
            <span>Wishlist ({whishListCount})</span>
            <span>Cart ({cartCount})</span>
        
      </nav>
    </header>
  );
}

export default Header