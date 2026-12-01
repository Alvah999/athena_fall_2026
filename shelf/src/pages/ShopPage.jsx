import { useEffect, useState } from "react";
import { getCategories, getProducts, getProductsByCategory } from "../data/api";
import { CategoryFilter } from "../components/CategoryFilter";
import SearchBar from "../components/SearchBar";
import ProductCard from "../components/ProductCard";
import Hero from "../components/Hero";

const ShopPage = ({ wishList, cart, onToggleWish, onAddToCart }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);

  const productsPerPage = 12;
  const totalPages = Math.ceil(products.length / productsPerPage);
  const startIndex = (page - 1) * productsPerPage;

  const currentProducts = products.slice(
    startIndex,
    startIndex + productsPerPage
  );

  useEffect(() => {
    async function loadData() {
      const result = await getProducts("");
      setProducts(result);
      setLoading(false);
    }

    loadData();
    getCategories().then(setCategories);
  }, []);

  async function handleCategory(slug) {
    setCategory(slug);
    setPage(1);
    setLoading(true);

    const result =
      slug === "all"
        ? await getProducts("")
        : await getProductsByCategory(slug);

    setProducts(result);
    setLoading(false);
  }

  async function handleSearch(query) {
    setCategory("all");
    setPage(1);
    setLoading(true);

    const result = await getProducts(query);

    setProducts(result);
    setLoading(false);
  }

  return (
    <div>

      <Hero />

      <div id="shop" className="scroll-mt-6">

        <SearchBar onSearch={handleSearch} />

        <CategoryFilter
          categories={categories}
          active={category}
          onSelect={handleCategory}
        />

        {loading && (
          <p className="py-20 text-center text-muted">
            Loading...
          </p>
        )}

        {!loading && products.length === 0 && (
          <p className="py-20 text-center text-muted">
            No products found.
          </p>
        )}

        {!loading && (
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4">

            {currentProducts.map((product) => (
              <ProductCard
                product={product}
                key={product.id}
                isWished={wishList.some((p) => p.id === product.id)}
                inCart={cart.some((p) => p.id === product.id)}
                onAddToCart={onAddToCart}
                onToggleWish={onToggleWish}
              />
            ))}

          </div>
        )}

        {!loading && totalPages > 1 && (
          <div className="my-10 flex flex-wrap items-center justify-center gap-2">

            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="rounded-full bg-surface px-4 py-2 font-semibold disabled:opacity-40"
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => (
              <button
                key={index}
                onClick={() => setPage(index + 1)}
                className={`size-10 rounded-full font-semibold ${
                  page === index + 1
                    ? "bg-accent text-white"
                    : "bg-surface text-ink"
                }`}
              >
                {index + 1}
              </button>
            ))}

            <button
              onClick={() => setPage(page + 1)}
              disabled={page === totalPages}
              className="rounded-full bg-surface px-4 py-2 font-semibold disabled:opacity-40"
            >
              Next
            </button>

          </div>
        )}

      </div>
    </div>
  );
};

export default ShopPage;