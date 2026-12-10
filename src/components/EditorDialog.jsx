import { useEffect, useRef } from 'react';

export function EditorDialog({
  open,
  draft,
  hasSource,
  history,
  onDraftChange,
  onSave,
  onRemove,
  onClose,
}) {
  const dialogRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      textareaRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      id="editor"
      ref={dialogRef}
      aria-labelledby="editorTitle"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="editorTitle">Your script</h2>
      <p>
        Paste or type your script. To color-code speakers, put each speaker’s name followed by a
        colon on its own line.
      </p>
      <textarea
        id="draft"
        ref={textareaRef}
        aria-label="Script text"
        placeholder="Paste your script here"
        value={draft}
        onChange={(e) => onDraftChange(e.target.value)}
      />
      <h3 id="historyTitle" hidden={!history.length}>
        Script history
      </h3>
      <div id="history" className="row">
        {history.map((text, index) => {
          const preview = text.replace(/\s+/g, ' ');
          const label = preview.length > 64 ? `${preview.slice(0, 64)}…` : preview;
          return (
            <button
              key={index}
              type="button"
              onClick={() => {
                onDraftChange(text);
                textareaRef.current?.focus();
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="actions">
        <button id="removeScript" hidden={!hasSource} onClick={onRemove}>
          Back to sample
        </button>
        <button id="cancel" onClick={onClose}>
          Cancel
        </button>
        <button id="apply" className="primary" onClick={onSave}>
          Save script
        </button>
      </div>
    </dialog>
  );
}
