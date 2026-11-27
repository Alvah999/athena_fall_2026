import { useState } from "react";

function LikeButton(){
    const [liked, setLiked] = useState(false)
    return(
        <div>
            <button onClick={() => setLiked(!liked)} style={{color:liked ? 'red' : 'black'}}>
            {liked ? '❤️' : '🤍'} 
            </button>
        </div>
    )
}

export default LikeButton