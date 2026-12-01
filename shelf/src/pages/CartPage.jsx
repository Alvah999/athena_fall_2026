import React from 'react'
import { useNavigate } from 'react-router'

export const CartPage = ({ cart, onIncrease, onDecrease, onRemove, onClearCart }) => {
    const navigate = useNavigate();

    if (cart.length === 0) {
        return <p className='py-20 text-center text-muted'>Your cart is empty</p>
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

    function placeOrder() {
        onClearCart();
        navigate("/thank-you");
    }

    return (
        <div className='mx-auto max-w-2xl'>
            <h2 className='mb-4 font-display text-2xl font-bold'>Cart</h2>

            {
                cart.map((item) => (
                    <div key={item.id} className='flex items-center gap-3 border-b border-ink/10 py-4'>

                        <img src={item.thumbnail} alt={item.title} className='size-16 rounded-xl bg-surface object-contain' />

                        <div className='flex-1'>
                            <h3 className='font-semibold'>{item.title}</h3>
                            <p className='text-sm text-muted'>${item.price}</p>
                        </div>

                        <button onClick={() => onDecrease(item.id)} disabled={item.qty === 1} className='size-8 rounded-full bg-surface font-bold disabled:opacity-40'>-</button>

                        <span className='w-5 text-center font-semibold'>{item.qty}</span>

                        <button onClick={() => onIncrease(item.id)} className='size-8 rounded-full bg-surface font-bold'>+</button>

                        <button onClick={() => onRemove(item.id)} className='ml-2 text-muted hover:text-heart'>x</button>

                    </div>
                ))
            }

            <p className='mt-6 text-right font-display text-3xl font-bold'>Total: ${total.toFixed(2)}</p>

            <button onClick={placeOrder} className='mt-6 w-full bg-accent py-3 font-semibold text-white hover:text-ink rounded-full'>Place Order</button>
        </div>
    )
}