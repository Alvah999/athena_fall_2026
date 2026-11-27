import { useState } from "react"

function NameInput(){
    const [name, setName] = useState("");
    return(
        <div>
            <input type="text" value={name} maxLength={20} onChange={(e) => setName(e.target.value)}/>
            <span>{name.length} / 20</span>
                <h3>{name ? `Hi!  ${name}` : `Put ur Name!`}</h3>
               
        </div>
    )
}

export default NameInput