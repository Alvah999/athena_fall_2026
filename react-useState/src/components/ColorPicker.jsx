import { useState } from 'react'

const colors = ['tomato', 'gold', 'mediumseagreen', 'royalblue', 'orchid']

function ColorPicker() {
  const [color, setColor] = useState('tomato')

  return (
    <div className="p-6">
      {/* Сонгосон өнгө state-ээс ирнэ */}
      <div className="h-32 w-32 rounded-xl" style={{ backgroundColor: color }}></div>
      <p className="mt-2 font-semibold">{color}</p>

      <div className="mt-4 flex gap-2">
        {colors.map((c) => (
          <button
            key={c}
            onClick={() => setColor(c)}
            aria-label={c}
            className={`h-10 w-10 rounded-full ${c === color ? 'ring-4 ring-black' : ''}`}
            style={{ backgroundColor: c }}
          ></button>
        ))}
      </div>
    </div>
  )
}

export default ColorPicker