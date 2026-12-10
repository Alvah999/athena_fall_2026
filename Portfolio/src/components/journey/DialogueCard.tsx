"use client";

import type { Chapter } from "@/data/journey";

type Props = {
  chapter: Chapter;
};

/**
 * The parchment card that carries the written beat. The dialogue line is
 * shown as Mini KHUSLEN's speech; the body remains readable text.
 */
export default function DialogueCard({ chapter }: Props) {
  return (
    <article className="chapter-copy" data-testid="chapter-copy">
      <p className="chapter-kicker">{chapter.kicker}</p>
      <h2>{chapter.title}</h2>
      {chapter.dialogue ? (
        <p className="chapter-dialogue">
          <span aria-hidden="true">“</span>
          {chapter.dialogue}
          <span aria-hidden="true">”</span>
          {chapter.speaker ? (
            <span className="chapter-speaker"> — {chapter.speaker}</span>
          ) : null}
        </p>
      ) : null}
      <p className="chapter-body">{chapter.body}</p>
    </article>
  );
}
