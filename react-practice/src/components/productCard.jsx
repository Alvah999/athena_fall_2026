function ProductCard({ name, price, image }) {
  return (
    <div className="card">
      <img src={image} alt={name} width={200} />
      <h3>{name}</h3>
      <p>{price.toLocaleString('en-US')}₮</p>
      
    </div>
  )
}

export default ProductCard