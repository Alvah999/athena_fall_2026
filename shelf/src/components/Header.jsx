import {Link, NavLink} from "react-router"

function linkClass({isActive}){
  return isActive ? "text-ink" : "text-muted hover:text-ink";
}
function Header({ whishListCount, cartCount }) {
  return (
    <header className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 pt-10 pb-6 ">
      <Link className="font-display text-4xl font-bold">
      shelf
      </Link>

      <nav className="flex gap-6 font-semibold">
        <NavLink to ={'/'} className={linkClass}>Shop</NavLink>
        <NavLink to ={'/wishList'} className={linkClass}>Wishlist ({whishListCount})</NavLink>
        <NavLink to ={'/cart'} className={linkClass}>cart ({cartCount})</NavLink>
      </nav>

    </header>
  );
}

export default Header