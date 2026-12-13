import { useEffect, useRef } from 'react';

export const RAZORPAY_URL = 'https://razorpay.me/@fuudr';

export function CoffeeDialog({ open, onClose }) {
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
      id="coffeeDialog"
      className="coffee-dialog"
      ref={dialogRef}
      aria-labelledby="coffeeTitle"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="coffeeTitle">Buy us a coffee</h2>
      <p>
        If First Take helped you record a better take, you can support the project. It’s completely
        optional.
      </p>
      <div className="actions">
        <button type="button" className="coffee-dismiss" onClick={onClose}>
          Not now
        </button>
        <a
          className="primary coffee-pay"
          href={RAZORPAY_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Pay on Razorpay ↗
        </a>
      </div>
    </dialog>
  );
}
