import { useState } from "react";

function MiniToDo() {
  const [input, setInput] = useState("");
  const [todos, setTodos] = useState([]);

  function addTodo() {
    if (input.trim() === "") return;

    setTodos([...todos, { id: Date.now(), input }]);
    setInput("");
  }

  function removeTodo(id) {
    setTodos(todos.filter((t) => t.id !== id));
  }

  return (
    <div>
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button onClick={addTodo}>+</button>
      <ul style={{ listStyle: "none" }}>
        {todos.map((t) => (
          <li key={t.id}>
            {t.input} <button onClick={() => removeTodo(t.id)}>x</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MiniToDo;
