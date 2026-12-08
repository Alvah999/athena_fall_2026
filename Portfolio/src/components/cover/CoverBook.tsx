export default function CoverBook() {
  return (
    <div className="cover-art" aria-hidden="true">
      <div className="book-shadow" />
      <div className="book">
        <div className="book-page book-left">
          <span className="sketch-line a" />
          <span className="sketch-line b" />
          <span className="sketch-line c" />
          <svg className="sketch-star" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 2.5c.7 5.4 3.6 8.3 9 9-5.4.7-8.3 3.6-9 9-.7-5.4-3.6-8.3-9-9 5.4-.7 8.3-3.6 9-9Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
          <svg className="sketch-heart" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 20s-7-4.4-7-9.3A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7 2.7C19 15.6 12 20 12 20Z"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </svg>
          <div className="peek-eyes">
            <span className="peek-eye">
              <span />
            </span>
            <span className="peek-eye">
              <span />
            </span>
          </div>
        </div>
        <div className="book-page book-right" />
        <div className="page-edge" />
        <span className="hand book-note">hello from Mini K</span>
        <svg className="book-thread" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            d="M38 76 C 30 55, 68 58, 60 38 S 82 20, 88 12"
            fill="none"
            stroke="#5E448A"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeDasharray="0.5 3.2"
            opacity="0.75"
          />
        </svg>
      </div>
    </div>
  );
}
