import { useState } from "react"

function NameInput(){
    const [name, setName] = useState("")
    return(
        <>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} className="border:1px solid text-accent" />
            <h3>Hi, {name}</h3>
        </>
    )
}
export default NameInput