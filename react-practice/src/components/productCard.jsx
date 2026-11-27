function ProductCard({ name, price, image, stock }) {
  console.log(stock);
  
  return (
    <div className="card">
      <img src={image} alt={name} />
      <h2>{name}</h2>
      <p>{price.toLocaleString("en-US")}</p>

      {stock === 0 ? (
        <p style={{ color: 'red' }}>Finished</p>
      ) : (
        <p style={{ color: 'green' }}>{stock} available.</p>
      )}

      {stock > 0 && stock < 5 && (
        <p style={{color:'yellow'}}>Finishing soon!</p>)}

      {price > 300000 ? (
        <p style={{color:'red'}}>Expensive</p> 
        ):(
        <p style={{color:'green'}}>Reasonable</p>
        )}
      
    </div>
  )
}

export default ProductCard;
