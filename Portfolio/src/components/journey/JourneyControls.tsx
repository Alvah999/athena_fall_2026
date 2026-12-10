"use client";

type Props = {
  atStart: boolean;
  atEnd: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onReplay: () => void;
};

export default function JourneyControls({
  atStart,
  atEnd,
  onPrevious,
  onNext,
  onReplay,
}: Props) {
  return (
    <div className="journey-controls">
      <button
        type="button"
        className="journey-arrow"
        onClick={onPrevious}
        disabled={atStart}
        aria-label="Previous chapter"
      >
        ↑
      </button>
      {atEnd ? (
        <button type="button" className="btn btn-secondary btn-small" onClick={onReplay}>
          Open the book again
        </button>
      ) : null}
      <button
        type="button"
        className="journey-arrow"
        onClick={onNext}
        disabled={atEnd}
        aria-label="Next chapter"
      >
        ↓
      </button>
    </div>
  );
}
