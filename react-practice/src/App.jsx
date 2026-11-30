import "./App.css";
import Greetings from "./components/Greetings";
import Header from "./components/header";
import Footer from "./components/footer";
import ProductCard from "./components/productCard";
import ProductList from "./components/ProductList";
import Card from "./components/Card";
import LikeButton from "./components/LikeButton";
import NameInput from "./components/NameInput";
import MiniToDo from "./components/MiniToDo";

function App() {
  return (
    <>
      <Header />

      <main className="app-content">

        <Greetings/>
        <Greetings />
        <Greetings />

        <ProductCard
          name="lolo"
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

        <ProductList />

        <Card title="Profile">
          <p>Frontend Develeoper</p>
          <button>View Profile</button>
        </Card>

        <Card title="Projects">
          <p>ERP</p>
          <button>View Projects</button>
        </Card>

        <Card title="Price">
          <p>Web: 5000000</p>
          <button>Collab</button>
        </Card>

        <LikeButton />
        <LikeButton />
        <LikeButton />
        <br />
        <NameInput />

        <MiniToDo />

        
      </main>

      <Footer />
    </>
  );
}

export default App;
