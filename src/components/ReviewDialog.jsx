import { useEffect, useRef } from 'react';

export function ReviewDialog({
  open,
  takeUrl,
  takeFilename,
  onSaveVideo,
  onBack,
  onNextTake,
}) {
  const dialogRef = useRef(null);
  const videoRef = useRef(null);
  const saveRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      saveRef.current?.focus();
    } else if (!open && dialog.open) {
      videoRef.current?.pause();
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      id="review"
      ref={dialogRef}
      aria-labelledby="reviewTitle"
      onClose={() => videoRef.current?.pause()}
      onCancel={(e) => {
        e.preventDefault();
        onBack();
      }}
    >
      <h2 id="reviewTitle">Your take is ready</h2>
      <video
        id="takePreview"
        ref={videoRef}
        src={takeUrl || undefined}
        controls
        playsInline
        aria-label="Recorded take"
      />
      <div className="actions">
        <button id="back" onClick={onBack}>
          Back to prompter
        </button>
        <button id="next" onClick={onNextTake}>
          Set up next take
        </button>
        <a
          id="save"
          ref={saveRef}
          className="save"
          href={takeUrl || undefined}
          download={takeFilename || undefined}
          onClick={onSaveVideo}
        >
          Save video
        </a>
      </div>
    </dialog>
  );
}
