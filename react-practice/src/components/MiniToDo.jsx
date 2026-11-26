import { useState } from 'react';

function MiniToDo() {
  // Оруулах талбарт бичиж байгаа текст
  const [input, setInput] = useState('');

  // Нэмсэн ажлуудын жагсаалт. Эхэндээ хоосон байна.
  const [todos, setTodos] = useState([]);

  function addTodo() {
    // Текстийн эхлэл, төгсгөлийн зайг арилгана.
    const text = input.trim();

    // Хоосон текст байвал ажил нэмэхгүй.
    if (!text) return;

    // Шинэ ажил бүрд давтагдашгүй ID өгнө.
    const newTodo = { id: crypto.randomUUID(), text };

    // Өмнөх ажлуудыг хуулж, шинэ ажлыг жагсаалтын төгсгөлд нэмнэ.
    setTodos((currentTodos) => [...currentTodos, newTodo]);

    // Ажил нэмсний дараа оруулах талбарыг хоосолно.
    setInput('');
  }

  function deleteTodo(id) {
    // Устгах ажлын ID-аас өөр ID-тай бүх ажлыг үлдээнэ.
    setTodos((currentTodos) =>
      currentTodos.filter((todo) => todo.id !== id)
    );
  }

  return (
    <div>
      {/* Хэрэглэгч бичих бүрд input-ийн утгыг шинэчилнэ. */}
      <input
        type="text"
        aria-label="Шинэ ажил"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Хийх ажлаа бичээрэй"
      />

      {/* + товчийг дарахад addTodo ажиллана. */}
      <button type="button" onClick={addTodo} aria-label="Ажил нэмэх">
        +
      </button>

      <ul style={{ listStyle: "none" }}>
        {/* map нь ажил бүрийг нэг <li> болгон харуулна.
            React нь key ашиглан жагсаалтын мөр бүрийг танина. */}
        {todos.map((todo) => (
          <li key={todo.id}>
            {todo.text}{' '}
            {/* Энэ мөрийн ажлын ID-г deleteTodo руу дамжуулна. */}
            <button type="button" onClick={() => deleteTodo(todo.id)}>
              Устгах
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  
}

export default MiniToDo;