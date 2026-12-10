export function Guide() {
  return (
    <section className="info-content landing-guide" id="how-to-use" aria-labelledby="guide-title" tabIndex={-1}>
      <h2 id="guide-title">How to use</h2>
      <p className="info-lead">Go from a pasted script to a downloadable take in four steps.</p>
      <ol className="guide-steps">
        <li><h3>Add your script</h3><p>Choose <strong>Paste your script</strong> and select <strong>Save script</strong>. For speaker colors, put each speaker’s name on its own line followed by a colon.</p></li>
        <li><h3>Set your pace</h3><p>Adjust <strong>Text size</strong> and <strong>Speed</strong> under <strong>Settings</strong> on mobile. Select <strong>Start scroll</strong> to rehearse with the camera off.</p></li>
        <li><h3>Record a take</h3><p>Choose <strong>Turn on camera</strong> and grant camera and microphone access. The script starts scrolling. Use <strong>Back to start</strong> to line up your opening, then select <strong>Record video</strong> and resume scrolling when ready.</p></li>
        <li><h3>Review and save</h3><p>Choose <strong>Stop recording</strong> to review, then <strong>Save video</strong> to download. Your take contains camera video and microphone audio. The script overlay stays in the studio and can be seen if you share your tab.</p></li>
      </ol>
      <section className="info-section">
        <h3>Keyboard shortcuts</h3>
        <dl className="shortcut-list">
          <div><dt><kbd>Space</kbd></dt><dd>Start or pause scrolling</dd></div>
          <div><dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Jump between script blocks</dd></div>
          <div><dt><kbd>Home</kbd> or <kbd>R</kbd></dt><dd>Return to the start</dd></div>
          <div><dt><kbd>F</kbd></dt><dd>Toggle fullscreen</dd></div>
        </dl>
      </section>
      <section className="info-section">
        <h3>Camera or microphone blocked?</h3>
        <p>Open First Take over HTTPS or on localhost. Check the site permissions in your browser and your device’s privacy settings. If the camera is busy, close other apps using it, then try again.</p>
        <p>Still stuck? <a href="#contact">Contact us</a>.</p>
      </section>
    </section>
  );
}
