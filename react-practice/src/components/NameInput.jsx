function NameInput(){
    const [name, setName]
    return(
        <input type="text" value={name} onChange={(e) => setName(e.target.value)}maxLength={20}className="border:1px solid text-accent" />
        
    )
}
export default NameInput

