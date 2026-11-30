import React from 'react'

export const CategoryFilter = ({categories, active, onSelect}) => {
    function chipClass (slug){
        const color = active === slug ? "bg-ink text-paper" : "bg-surface text-ink hover:bg-ink/10"
        return `shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${color}`;
    }
    return (

        <div className='mt-6 flex gap-2 overflow-x-auto pb-2'>
            <button onClick={() => onSelect("all")} className={chipClass("all")}>
                all
            </button>
            {
                categories.map((category) =>(
                    <button key ={category.slug} onClick={()=> onSelect(category.slug)} className={chipClass(category.slug)}>{category.name}</button>
                ))
            }
        </div>
    )
}