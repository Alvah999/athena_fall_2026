import "./App.css";
import ProfileCard from "./components/ProfileCard.jsx";
import Counter from "./components/counter.jsx";

function App() {
  const name = "Aka";

  return (
    <main>
      <h1>Hi, {name}!</h1>
      <p>My First React Page.</p>

      <h2>Our Team</h2>

      <ProfileCard
        name="Bat"
        role="Frontend Developer"
        skills={["HTML", "CSS", "JS", "React"]}
      />

      <ProfileCard
        name="Ling Long"
        role="Developer"
        skills={["Beating up people"]}
      />

      <Counter />
    </main>
  );
}

export default App;