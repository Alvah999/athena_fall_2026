import Greetings from "./components/Greetings";
import Header from "./components/header";
import Footer from "./components/footer";
import ProductCard from "./components/productCard";
import ProductList from "./components/ProductList";

function App() {
  return (
    <>
      <Header />

      <main>
        <Greetings />

        <ProductCard
          name="Cactus"
          price={2500000}
          image="https://picsum.photos/200"
        />

        <ProductCard
          name="Picture"
          price={45000}
          image="https://picsum.photos/201"
        />

        <ProductCard
          name="Travel"
          price={120000}
          image="https://picsum.photos/202"
        />

        <ProductList/>
      </main>

      <Footer />
    </>
  );
}

export default App;