import { useEffect, useRef } from 'react';
import { SampleScript } from './SampleScript.jsx';

export function Stage({
  cameraOn,
  cameraRef,
  backgroundRef,
  backgroundReady,
  freeRecording,
  readerRef,
  scriptRef,
  blocks,
  shortCues,
  cues,
  cueIndex,
  onMoveCue,
  hasScript,
  hasHistory,
  tailPx,
  onOpenEditor,
  onTryExample,
  onManualScroll,
  onBlockClick,
}) {
  const cueRef = useRef(null);

  useEffect(() => {
    if (shortCues && cues.length) cueRef.current?.focus({ preventScroll: true });
  }, [shortCues, cues.length]);

  return (
    <main id="stage" className={cameraOn ? 'camera-on' : undefined}>
      <video
        id="camera"
        ref={cameraRef}
        hidden={!cameraOn}
        muted
        autoPlay
        playsInline
        aria-label="Mirrored camera preview"
      />
      <canvas className="background-preview" ref={backgroundRef} hidden={!cameraOn || !backgroundReady} aria-label="Camera with virtual background" />
      {freeRecording && !cameraOn && <p className="free-recording-hint">Turn on the camera when you’re ready to record.</p>}
      <div
        hidden={freeRecording}
        id="reader"
        ref={readerRef}
        tabIndex={0}
        aria-label="Script"
        onWheel={onManualScroll}
        onTouchStart={onManualScroll}
      >
        {shortCues ? (
          <div className="short-cues-view">
            <p className="cue-intro">
              See one talking point at a time. Glance at it, then look at the camera and say it in your own words.
            </p>
            {cues.length > 0 ? (
              <section className="short-cue" aria-label={hasScript ? 'Script cues' : 'Example cues'}>
                <p className="short-cue-text" id="short-cue" ref={cueRef} tabIndex={-1} aria-live="polite">
                  {cues[cueIndex]}
                </p>
                <div className="short-cue-nav">
                  <button type="button" disabled={cueIndex === 0} onClick={() => onMoveCue(-1)}>
                    Previous cue
                  </button>
                  <span>{cueIndex + 1} of {cues.length}</span>
                  <button type="button" disabled={cueIndex >= cues.length - 1} onClick={() => onMoveCue(1)}>
                    Next cue
                  </button>
                </div>
              </section>
            ) : (
              <div className="short-cues-empty">
                <button type="button" className="primary" onClick={onOpenEditor}>
                  Paste your script
                </button>
                <button type="button" onClick={onTryExample}>
                  Try an example
                </button>
              </div>
            )}
            <p className="short-cue-note">Cues won’t appear in your saved video.</p>
          </div>
        ) : !hasScript ? (
          <SampleScript hasHistory={hasHistory} onOpenEditor={onOpenEditor} />
        ) : (
          <div
            id="script"
            ref={scriptRef}
            style={{ '--tail': `${tailPx}px` }}
            onClick={(e) => {
              const block = e.target.closest('p, h2');
              if (block) onBlockClick(block);
            }}
          >
            {blocks.map((block, index) =>
              block.type === 'heading' ? (
                <h2 key={index} className={block.className || undefined}>
                  {block.text}
                </h2>
              ) : (
                <p key={index} className={block.className || undefined}>
                  {block.text}
                </p>
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}
