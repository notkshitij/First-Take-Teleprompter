const SAMPLE_LINES = [
  {
    speaker: 'Founder 1',
    className: 'speaker-1',
    text: 'Hi, I’m [name], co-founder of [startup]. We help [customers] solve [problem].',
  },
  {
    speaker: 'Founder 2',
    className: 'speaker-2',
    text: 'I’m [name]. Here’s how our product works: [explain it in one sentence]. So far, we’ve [share one concrete milestone].',
  },
];

const CHAR_DELAY_SEC = 0.022;

/**
 * Renders text with per-character `blurIn` animation delays while grouping
 * words so multi-line sample text wraps cleanly at spaces.
 */
function BlurInLine({ text, startIndex }) {
  const tokens = text.split(/(\s+)/);
  let idx = startIndex;

  return (
    <>
      {tokens.map((token, tokenIdx) => {
        if (!token) return null;
        if (/^\s+$/.test(token)) {
          return token.split('').map((ch) => {
            const delay = `${(idx * CHAR_DELAY_SEC).toFixed(3)}s`;
            return (
              <span key={`s-${idx++}`} className="char" style={{ animationDelay: delay }}>
                {ch}
              </span>
            );
          });
        }
        return (
          <span key={`w-${tokenIdx}`} className="typewriter-word">
            {token.split('').map((ch) => {
              const delay = `${(idx * CHAR_DELAY_SEC).toFixed(3)}s`;
              return (
                <span key={`c-${idx++}`} className="char" style={{ animationDelay: delay }}>
                  {ch}
                </span>
              );
            })}
          </span>
        );
      })}
    </>
  );
}

export function SampleScript({ hasHistory, onOpenEditor }) {
  let offset = 0;

  return (
    <div id="empty">
      <section className="sample" aria-labelledby="sampleTitle">
        <h2 className="sample-title" id="sampleTitle">
          Sample script
        </h2>
        {SAMPLE_LINES.map((line) => {
          const startIndex = offset;
          offset += line.text.length;

          return (
            <div key={line.speaker} className={`sample-line ${line.className}`}>
              <h3>{line.speaker}</h3>
              <p aria-label={line.text}>
                <BlurInLine text={line.text} startIndex={startIndex} />
              </p>
            </div>
          );
        })}
      </section>
      <div className="sample-footer">
        <button id="addScript" className="primary" onClick={onOpenEditor}>
          Paste your script
        </button>
        <button id="openHistory" hidden={!hasHistory} onClick={onOpenEditor}>
          Script history
        </button>
      </div>
    </div>
  );
}
