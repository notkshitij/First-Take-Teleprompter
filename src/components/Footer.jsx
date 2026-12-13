export function Footer({ statusText, takeUrl, takeFilename, onSaveVideo, isRecording, onOpenCoffee }) {
  return (
    <footer>
      <span id="status" role="status">
        {statusText}
      </span>
      <a
        id="latest"
        hidden={!takeUrl}
        href={takeUrl || undefined}
        download={takeFilename || undefined}
        onClick={onSaveVideo}
      >
        Save latest video
      </a>
      <span className="footer-credit">Powered by Fuudr</span>
      <button
        type="button"
        className="coffee-link"
        hidden={isRecording}
        onClick={onOpenCoffee}
      >
        ☕ Buy us a coffee
      </button>
    </footer>
  );
}
