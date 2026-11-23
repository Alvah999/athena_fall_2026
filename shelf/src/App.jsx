import './App.css';
import Header from './components/Header';
import ProductCard from './components/ProductCard';
import products from "./data/products";

function App() {
  return (
    <div>
      <Header/>
      <main className='mx-auto max-w-6xl px-6'>
        <p>{products.length} products.</p>
        <div className='mt-6 grid grid-cols-4 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4'>
          {
            products.map((product) => (
              <ProductCard product={product} key={product.id}/>
            ))
          }
        </div>
      </main>
    </div>
  );
}

export default App;