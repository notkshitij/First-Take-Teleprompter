import { useEffect, useRef } from 'react';

export function HelpDialog({ open, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      id="help"
      ref={dialogRef}
      aria-labelledby="helpTitle"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="helpTitle">Record your founder video</h2>
      <p>
        Use this teleprompter for accelerator applications and founder introductions. Start with who
        you are, what you’re building, and one thing you’ve achieved so far.
      </p>
      <p>
        Paste your script, then turn on the camera. The script starts scrolling when the preview
        appears. Adjust the Speed slider or press Space to pause or resume.
      </p>
      <p>
        Record video captures your camera and microphone. The script overlay stays on screen and is
        visible if you share this tab. Stop recording or turn off the camera to review and save your
        take.
      </p>
      <p>
        Try desktop Chrome and allow both camera and microphone permissions. If file access is
        blocked, open the page through localhost. Scroll playback also works offline with the
        camera off.
      </p>
      <p>Use ↑ and ↓ to jump between paragraphs, Home or R to restart, and F for fullscreen.</p>
      <p className="help-links">
        <a href={`${import.meta.env.BASE_URL}#how-to-use`} target="_blank" rel="noopener">How to use</a>
        <a href={`${import.meta.env.BASE_URL}#contact`} target="_blank" rel="noopener">Contact us</a>
      </p>
      <div className="actions">
        <button id="closeHelp" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
