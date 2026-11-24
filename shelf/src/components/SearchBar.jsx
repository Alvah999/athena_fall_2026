import React, { useState } from 'react'

const SearchBar = (onSearch) => {
    const [text, setText] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        onSearch(text);
    }
  return (
    <form onSubmit={handleSubmit} className='flex border-b-2 border-ink '>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder='Seach poducts...' className='flex-1 bg-transparent py-3 tetx-lg placeholder:text-muted focus:outline-none' />
        <button className='px-2 font-semibold'>Search</button>
    </form>
    
  )
}

export default SearchBar
