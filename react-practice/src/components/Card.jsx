function Card({ title, children }) {
  return (
    <div style={{border:'1px solid #ccc', margin:8, padding:16}}>
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export default Card;
