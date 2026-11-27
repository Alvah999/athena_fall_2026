import ProductCard from "./productCard";

const products = [
  { id: 1, name: "chair", price: 19900, stock: 3, image:'https://picsum.photos/id/24/200'},
  { id: 2, name: "chair", price: 19900, stock: 3, image:'https://picsum.photos/id/2/200'},
  { id: 3, name: "chair", price: 19900, stock: 3,image:'https://picsum.photos/id/4/200' },
  { id: 4, name: "chair", price: 19900, stock:203,image:'https://picsum.photos/id/43/200' },
  { id: 5, name: "Sofa", price: 19900, stock:203,image:'https://picsum.photos/id/43/200' },
];

function ProductList() {
  return (
    <div>
      {products.map((p) => (
        <ProductCard
          key={p.id}
          name={p.name}
          price={p.price}
          image={p.image}
          stock={p.stock}
        />
      ))}
    </div>
  );
}

export default ProductList;
