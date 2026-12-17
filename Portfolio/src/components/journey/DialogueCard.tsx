"use client";

import type { Chapter } from "@/data/journey";

type Props = {
  chapter: Chapter;
  /**
   * When the character-anchored bubble carries the voice, hide the duplicate
   * dialogue line on the parchment card (keep kicker/title/body).
   */
  voiceInWorld?: boolean;
};

/**
 * The parchment card that carries the written beat. Spoken lines move to the
 * floating bubble when `voiceInWorld` is set; the body stays readable text.
 */
export default function DialogueCard({
  chapter,
  voiceInWorld = false,
}: Props) {
  return (
    <article
      className={
        voiceInWorld ? "chapter-copy chapter-copy--slim" : "chapter-copy"
      }
      data-testid="chapter-copy"
    >
      <p className="chapter-kicker">{chapter.kicker}</p>
      <h2>{chapter.title}</h2>
      {!voiceInWorld && chapter.dialogue ? (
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
