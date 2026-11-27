import { useState } from "react"

function Counter(){
    const [value, setValue] = useState(0)
    return(
        <div>
            <button onClick={()  => setValue(value-1)} disabled={value===0}>-1</button>
            <button onClick={() => setValue(0)}>Reset</button>
            <button onClick={() => setValue(value+1)}>+1</button>
            <h4 style={{color: value >= 10 ? 'red' : undefined}}>{value}</h4>
            
        </div>
        
    )
}

export default Counter