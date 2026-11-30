import React from 'react'
import {CiHeart } from "react-icons/ci";
import {FaHeart } from "react-icons/fa";
import { Link } from 'react-router';

const ProductCard = ({product, isWished, inCart, onToggleWish, onAddToCart}) => {
  return (
    <div className='flex flex-col'>
      <div className='relative rounded-2x bg-surface p-6 '>
        <Link to={`product/${product.id}`}><img src={product.images[0]} alt="product.title" /></Link>
       
        <button onClick={() => onToggleWish(product)} className='absolute top-3 right-4 text-2xl text-muted'>
          {
            isWished ? <FaHeart /> : <CiHeart /> 
          }
          </button>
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
      <button onClick={() => onAddToCart(product)} disabled={product.stock === 0} className='mt-auto w-full rounded-full bg-accent py-2 font-semibold text-white hover:bg-ink'>Add to cart</button>
      {inCart ? "In cart🛍️" : "Add to cart"}
    </div>
  )
}

export default ProductCard
