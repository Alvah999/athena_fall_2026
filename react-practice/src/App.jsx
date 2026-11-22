import Greetings from "./components/Greetings";
import Header from "./components/header";
import Footer from "./components/footer";
import ProductCard from "./components/productCard";

function App() {
  return (
    <>
      <Header />

      <main>
        <Greetings />

        <ProductCard
          name="Laptop"
          price={2500000}
          image="https://picsum.photos/200"
        />

        <ProductCard
          name="Mouse"
          price={45000}
          image="https://picsum.photos/201"
        />

        <ProductCard
          name="Keyboard"
          price={120000}
          image="https://picsum.photos/202"
        />
      </main>

      <Footer />
    </>
  );
}

export default App;