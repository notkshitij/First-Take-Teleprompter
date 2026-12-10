export function Footer({ statusText, takeUrl, takeFilename }) {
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
      >
        Save latest video
      </a>
      <span className="footer-credit">Powered by Fuudr</span>
    </footer>
  );
}
