"use client";

import type { DialogueReply } from "@/data/dialogue";

type Props = {
  text: string;
  replies?: DialogueReply[];
  onReply?: (replyId: string) => void;
  /** Compact mode for the 3D Html anchor; full mode for DOM fallback. */
  compact?: boolean;
  /** Hide reply chips (capture / reduced chrome). */
  hideReplies?: boolean;
  /** HUD strip: reply chips only, no duplicated quote. */
  repliesOnly?: boolean;
};

/**
 * Parchment speech bubble. Character-anchored in the world via Html; also used
 * as an accessible live-region twin in the HUD.
 */
export default function SpeechBubble({
  text,
  replies = [],
  onReply,
  compact = false,
  hideReplies = false,
  repliesOnly = false,
}: Props) {
  const showReplies = !hideReplies && replies.length > 0 && onReply;

  if (repliesOnly) {
    if (!showReplies) return null;
    return (
      <ul
        className="speech-bubble-replies speech-bubble-replies--solo"
        role="list"
        data-testid="speech-replies"
      >
        {replies.map((reply) => (
          <li key={reply.id}>
            <button
              type="button"
              className="speech-bubble-reply"
              onClick={() => onReply(reply.id)}
            >
              {reply.label}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      className={compact ? "speech-bubble speech-bubble--compact" : "speech-bubble"}
      data-testid="speech-bubble"
    >
      <p className="speech-bubble-line">
        <span aria-hidden="true">“</span>
        {text}
        <span aria-hidden="true">”</span>
      </p>
      <p className="speech-bubble-speaker">Mini KHUSLEN</p>
      {showReplies ? (
        <ul
          className="speech-bubble-replies"
          role="list"
          data-testid="speech-replies"
        >
          {replies.map((reply) => (
            <li key={reply.id}>
              <button
                type="button"
                className="speech-bubble-reply"
                onClick={() => onReply(reply.id)}
              >
                {reply.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
