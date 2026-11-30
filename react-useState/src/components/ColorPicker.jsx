import { useState } from "react";

function ColorPicker(){
    const colors = ['tomato', 'gold', 'mediumseagreen', 'royalblue', 'orchid'];
    const [color, setColor] = useState("tomato")
    return(
        <div style={{width:40, height:40,}}>
            <button onClick={() => colors((c) => )}></button>

        </div>
    )

}

