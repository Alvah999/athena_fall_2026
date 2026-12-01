import React, { useState } from 'react'
import { Search, X } from 'lucide-react'

const SearchBar = ({ onSearch }) => {
    const [text, setText] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        onSearch(text.trim());
    }

    function handleClear() {
        setText("");
        onSearch("");
    }

    return (
        <form
            onSubmit={handleSubmit}
            className='my-6 flex items-center gap-3 rounded-full border border-ink/10 bg-surface p-2 pl-5 transition-all focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10'
        >
            <Search size={20} className='shrink-0 text-muted' />

            <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder='Search products...'
                className='min-w-0 flex-1 bg-transparent py-2 text-sm placeholder:text-muted focus:outline-none sm:text-base'
            />

            {text && (
                <button
                    type='button'
                    onClick={handleClear}
                    className='rounded-full p-2 text-muted transition hover:bg-ink/5 hover:text-ink'
                    aria-label='Clear search'
                >
                    <X size={18} />
                </button>
            )}

            <button
                type='submit'
                className='shrink-0 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-80 sm:px-7'
            >
                Search
            </button>
        </form>
    )
}

export default SearchBar