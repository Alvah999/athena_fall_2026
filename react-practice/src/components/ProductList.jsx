import ProductCard from "./productCard";

const products = [
  {
    id: 1,
    name: "Дэвтэр",
    price: 3500,
    stock: 12,
    image: "https://picsum.photos/id/24/200",
  },
  {
    id: 2,
    name: "Stuff",
    price: 1200,
    stock: 0,
    image: "https://picsum.photos/id/26/200",
  },
  {
    id: 3,
    name: "Heels",
    price: 45000,
    stock: 3,
    image: "https://picsum.photos/id/21/200",
  },
  {
    id: 4,
    name: "Аяга",
    price: 12500,
    stock: 8,
    image: "https://picsum.photos/id/30/200",
  },
];
function ProductList() {
  return (
    <section>
      {products.map((p) => (
        <ProductCard
          key={p.id}
          name={p.name}
          price={p.price}
          image={p.image}
          stock={p.stock}
        />
      ))}
    </section>
  );
}
export default ProductList;
