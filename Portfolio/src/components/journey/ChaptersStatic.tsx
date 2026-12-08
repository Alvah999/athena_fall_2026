import { CHAPTERS } from "@/data/chapters";

export default function ChaptersStatic() {
  return (
    <section aria-labelledby="chapters-heading">
      <h2 id="chapters-heading" className="visually-hidden">
        The sketchbook chapters
      </h2>
      <ol className="static-chapters">
        {CHAPTERS.map((chapter) => (
          <li key={chapter.id}>
            <div>
              <p className="chapter-kicker">{chapter.kicker}</p>
              <h3>{chapter.title}</h3>
              <p>{chapter.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
