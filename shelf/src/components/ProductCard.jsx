import React from 'react'
import {CiHeart } from "react-icons/ci";

const ProductCard = ({product}) => {
  return (
    <div className='flex flex-col'>
      <div className='relative rounded-2x bg-surface p-6 '>
        <div className='mx-auto flex aspect-square w-4/5 items-center justify-center rounded-b-full text-7xl' style={{backgroundColor:product.color}}>{product.emoji}</div>
        <button className='absolute top-3 right-4 text-2xl text-muted'><CiHeart/></button>
      </div>
      <div className='mt-3 flex items-start justify-between gap-3 '>
        <h3 className='font-semibold'>{product.title}
            <p className='font-display font-medium'>{product.price}</p>
        </h3>
      </div>
      <div className='mb-3'>
        <p className='text-sm text-muted'>{product.category}</p>

        {product.stock === 0 && <p className='text-sm text-heart'>Out of stock</p>}
      </div>
      <div>
        <p className='text-sm'>Stock:{product.stock}</p>
        <p className='tetx-sm pb-0.5'>Rating:{product.rating}</p>
      </div>
      <button className='mt-auto w-full rounded-full bg-accent py-2 font-semibold text-white hover:bg-ink'>Add to cart</button>
    </div>
  )
}

export default ProductCard
