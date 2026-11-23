function ProductCard({ name, price, image, stock}) {
  return (
    <div className="card">
      <img src={image} alt={name} width={200} />
      <h3>{name}</h3>
      <p>{price.toLocaleString('en-US')}₮</p>

      {stock === 0 ?(
        <p style={{color:`red`}}>Out of stock.</p>
      ) : (
        <p style={{color:"green"}}>{stock} left.</p>
      )}
      {stock > 0 && stock < 5 && <p>Finishing soon.</p>}
      
    </div>
  )
}

export default ProductCard