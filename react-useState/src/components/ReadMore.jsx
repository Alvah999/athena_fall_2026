import { useState } from 'react'

function ReadMore(){
    const [isOpen, setIsOpen] = useState(false)
    return(
        <div>
            <h2>Read More — нуух / харуулах (7 мин)</h2>
            
            {isOpen && (
                <p className="mt-2 text-gray-600">
                    Each piece is a component. When data changes, React redraws only what is needed. Many companies use it, so
          it is a useful skill for your first frontend job.
                </p>
            )}

            <button 
            onClick={() => setIsOpen(!isOpen)} className="mt-2 text-blue-600 underline">
                {isOpen ? 'Show less' : 'Read More'}
                </button>

        </div>
    )
}

export default ReadMore;

