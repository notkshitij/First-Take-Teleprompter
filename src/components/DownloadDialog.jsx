import { useEffect, useRef } from 'react';
import { RAZORPAY_URL } from './CoffeeDialog.jsx';

export function DownloadDialog({ take, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (take && !dialog.open) dialog.showModal();
    else if (!take && dialog.open) dialog.close();
  }, [take]);

  return (
    <dialog
      ref={dialogRef}
      className="coffee-dialog download-dialog"
      aria-labelledby="download-title"
      aria-describedby="download-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <button type="button" className="coffee-dismiss download-close" aria-label="Close download dialog" onClick={onClose}>
        ×
      </button>
      <h2 id="download-title">Your video is ready</h2>
      <p id="download-description">
        If First Take helped, you can buy us a coffee. Your download is free either way.
      </p>
      <div className="actions">
        <a className="coffee-dismiss download-support" href={RAZORPAY_URL} target="_blank" rel="noopener noreferrer">
          ☕ Buy us a coffee ↗
        </a>
        <a className="primary coffee-pay" href={take?.url} download={take?.filename} onClick={() => setTimeout(onClose, 0)} autoFocus>
          Download video
        </a>
      </div>
    </dialog>
  );
}
