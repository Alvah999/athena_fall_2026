import { useState } from "react";

function NameMirror(){
    const [name, setName] = useState("")
    return(
        <div> 
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} maxLength={20}/> {name.length}/20
            <h3>Your text: {name}</h3>
        </div>
    )
}

export default NameMirror