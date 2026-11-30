import { useState } from 'react'

function LikeButton() {
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(120)

  // Нэг дарахад хоёр state хамт өөрчлөгдөнө
  function handleClick() {
    if (liked) {
      setLiked(false)
      setLikes(likes - 1)
    } else {
      setLiked(true)
      setLikes(likes + 1)
    }
  }

  return (
    <button
      onClick={handleClick}
      className={`m-6 rounded-full border px-5 py-2 text-lg ${liked ? 'border-red-500 text-red-500' : ''}`}
    >
      {liked ? '♥' : '♡'} {likes}
    </button>
  )
}

export default LikeButton