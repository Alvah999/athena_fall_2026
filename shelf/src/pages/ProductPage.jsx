import React from 'react'
import { useEffect } from 'react';
import { useState } from 'react';
import { Link, useParams } from 'react-router'
import { getProduct } from '../data/api';

const ProductPage = ({wishList, cart, onToggleWish, onAddToCart}) => {
    const {id} = useParams();
    const [product, setProduct] =useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadProduct() {
            const result = await getProduct(id);
            setProduct(result);
            setLoading(false);
        }
        loadProduct();
    }, [id]);

    if(loading) {
        return <p className='py-20 text-center text-muted'>Loading...</p>
    }

    const isWished = wishList.some((p) => p.wishList === product.id);
    const inCart = cart.some((p) => p.id === product.id);
  return (
    <div>
      <Link to={`/`} className= 'mb-6 inline-block font-stretch-semibold hover: text-ink'> Back to home</Link>

      <div className='grid gap-10 md:grid-cols-2'>
        <div className='rounded-3xl bg-surface p-8'>
            <img src={product.thumbnail} alt={product.title} className='aspect-square w-full object-contain' />
        </div>

        <div className='flex flex-col'>
            <p className='text-muted'>Brand: {product.brand ? `${product.brand}` : null}</p>


            <p className='text-muted'> Category: {product.category ? `${product.category}` : null}</p>



            <h2 className='mt-1 font-display text-3xl font-bold'>{product.title}</h2>
            <p className='text-muted mt-2'>{product.rating} /5</p>
        </div>
      </div>
    </div>
  )
}

export default ProductPage
