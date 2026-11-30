import { useState } from 'react'

function ShoppingList() {
  const [text, setText] = useState('')
  const [items, setItems] = useState([])

  function handleSubmit(e) {
    e.preventDefault() // хуудсыг дахин ачаалахгүй
    if (text.trim() === '') return // хоосон бол нэмэхгүй

    // push биш — шинэ массив үүсгэнэ
    setItems([...items, { id: Date.now(), name: text }])
    setText('') // талбарыг цэвэрлэнэ
  }

  function removeItem(id) {
    setItems(items.filter((item) => item.id !== id))
  }

  return (
    <div className="max-w-sm p-6">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Milk, bread..."
          className="flex-1 rounded border px-3 py-2"
        />
        <button className="rounded bg-blue-500 px-4 py-2 text-white">Add</button>
      </form>

      {items.length === 0 ? (
        <p className="mt-4 text-gray-500">Your list is empty</p>
      ) : (
        <>
          <p className="mt-4 font-semibold">{items.length} items</p>
          <ul>
            {items.map((item) => (
              <li key={item.id} className="flex justify-between border-b py-2">
                {item.name}
                <button onClick={() => removeItem(item.id)} className="text-gray-400 hover:text-red-500">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export default ShoppingList