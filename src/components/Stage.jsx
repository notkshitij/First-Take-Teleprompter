import { SampleScript } from './SampleScript.jsx';

export function Stage({
  cameraOn,
  cameraRef,
  readerRef,
  scriptRef,
  blocks,
  hasScript,
  hasHistory,
  tailPx,
  onOpenEditor,
  onManualScroll,
  onBlockClick,
}) {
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
      <div
        id="reader"
        ref={readerRef}
        tabIndex={0}
        aria-label="Script"
        onWheel={onManualScroll}
        onTouchStart={onManualScroll}
      >
        {!hasScript ? (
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
