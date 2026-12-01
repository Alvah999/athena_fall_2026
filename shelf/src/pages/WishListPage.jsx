import React from 'react'
import { Link } from 'react-router'
import ProductCard from '../components/ProductCard'

const WishListPage = ({wishList, cart, onToggleWish, onAddToCart}) => {
  return (
    <div>
      <h2 className='mb-8 font-display text-2xl font-bold'> Wishlist </h2>

      {
        wishList.length=== 0 ? (
            <p className='py-20 text-center text-muted'>Tap ♡ to save a product. <Link to={'/'}>Go to the shop</Link>
            </p>
        ) : (
            <div className='grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3 lg:grid-cols-4'>
                {
                    wishList.map((product) => (
                        <ProductCard 
                        key={product.id} 
                        product={product} 
                        isWished={true} 
                        inCart={cart.some((item) => item.id)} 
                        onToggleWish={onToggleWish} 
                        onAddToCart={{onAddToCart}} />
                    ))
                }
            </div>
        )
      }
    </div>
  )
}

export default WishListPage