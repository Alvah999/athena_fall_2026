import { useState } from "react";


 function LikeButton(){
    const [liked, setliked] = useState(false);

    return(
        <button onClick={() => setliked(!liked)}>{liked ? "❤️ Liked" : "🤍 Like"}</button>
    );
 }

 export default LikeButton