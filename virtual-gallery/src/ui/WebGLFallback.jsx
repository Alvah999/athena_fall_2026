export default function WebGLFallback() {
  return (
    <main className="gallery-fallback" role="alert">
      <h1>WebGL дэмжигдэхгүй байна</h1>
      <p>
        Энэхүү галерейг үзэхийн тулд WebGL дэмждэг хөтөч ашиглана уу. Хөтчийн
        тохиргооноос техник хангамжийн хурдатгалыг асаана уу.
      </p>
      <p className="gallery-fallback__en">
        This gallery needs a browser with WebGL enabled.
      </p>
    </main>
  )
}
