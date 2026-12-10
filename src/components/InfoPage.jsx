import { BrandTitle } from './BrandTitle.jsx';
import { SiteFooter } from './SiteFooter.jsx';

export const infoPages = {
  help: 'How to use',
  contact: 'Contact us',
  privacy: 'Privacy policy',
};

const contactEmail = 'solvers.real@gmail.com';

function Guide() {
  return (
    <>
      <p className="info-lead">Go from a pasted script to a downloadable take in four steps.</p>
      <ol className="guide-steps">
        <li><h2>Add your script</h2><p>Choose <strong>Paste your script</strong> and select <strong>Save script</strong>. For speaker colors, put each speaker’s name on its own line followed by a colon.</p></li>
        <li><h2>Set your pace</h2><p>Adjust <strong>Text size</strong> and <strong>Speed</strong>, then select <strong>Start scroll</strong> to rehearse with the camera off.</p></li>
        <li><h2>Record a take</h2><p>Choose <strong>Turn on camera</strong> and grant camera and microphone access. The script starts scrolling. Use <strong>Back to start</strong> to line up your opening, then select <strong>Record video</strong> and resume scrolling when ready.</p></li>
        <li><h2>Review and save</h2><p>Choose <strong>Stop recording</strong> to review, then <strong>Save video</strong> to download. Your take contains camera video and microphone audio. The script overlay stays in the studio and can be seen if you share your tab.</p></li>
      </ol>
      <section className="info-section">
        <h2>Keyboard shortcuts</h2>
        <dl className="shortcut-list">
          <div><dt><kbd>Space</kbd></dt><dd>Start or pause scrolling</dd></div>
          <div><dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Jump between script blocks</dd></div>
          <div><dt><kbd>Home</kbd> or <kbd>R</kbd></dt><dd>Return to the start</dd></div>
          <div><dt><kbd>F</kbd></dt><dd>Toggle fullscreen</dd></div>
        </dl>
      </section>
      <section className="info-section">
        <h2>Camera or microphone blocked?</h2>
        <p>Open First Take over HTTPS or on localhost. Check the site permissions in your browser and your device’s privacy settings. If the camera is busy, close other apps using it, then try again.</p>
        <p>Still stuck? <a href="?page=contact">Contact us</a>.</p>
      </section>
    </>
  );
}

function Contact() {
  return (
    <>
      <p className="info-lead">For recording problems, feedback, or privacy questions, email Fuudr and mention First Take.</p>
      <div className="contact-card">
        <h2>Email Fuudr</h2>
        <p>{contactEmail}</p>
        <a className="info-button" href={`mailto:${contactEmail}?subject=First%20Take%20support`}>Write an email <span aria-hidden="true">↗</span></a>
      </div>
      <section className="info-section">
        <h2>What to include</h2>
        <p>Tell us your browser and device, what you were trying to do, and any error message you saw. Leave private scripts and recordings out of your first message.</p>
        <p>For setup and troubleshooting, see <a href="?page=help">How to use</a>.</p>
      </section>
    </>
  );
}

function Privacy() {
  return (
    <>
      <p className="info-lead">How First Take handles your scripts, recordings, and website visits.</p>
      <p className="info-date">Last updated <time dateTime="2026-12-10">10 December 2026</time></p>
      <section className="info-section">
        <h2>Scripts and browser storage</h2>
        <p>First Take runs without an account. When you save a script, the app stores its text in this site’s local storage in your browser so you can reopen it from Script history. First Take does not upload scripts. To remove your history, clear this site’s data in your browser. <strong>Back to sample</strong> changes the active script and keeps your saved history.</p>
      </section>
      <section className="info-section">
        <h2>Camera, microphone, and recordings</h2>
        <p>First Take asks your browser for camera and microphone access when you choose <strong>Turn on camera</strong>. Your browser processes and previews the take locally. First Take does not upload the stream or the recording. The latest take is held in the open page until you record again, reload, or close it. A downloaded file stays wherever your browser saves it until you delete it.</p>
        <p>You can stop the camera and mic with <strong>Turn off camera</strong> and revoke access in your browser’s site settings.</p>
      </section>
      <section className="info-section">
        <h2>Hosting and fonts</h2>
        <p>The web host serves the site and may process request data such as your IP address. For the Vercel-hosted version, see <a href="https://vercel.com/legal/privacy-notice">Vercel’s privacy notice</a>. Your browser requests the Inter typeface from Google Fonts. See <a href="https://fonts.google.com/faq">Google Fonts’ FAQ</a>.</p>
      </section>
      <section className="info-section">
        <h2>Contacting us</h2>
        <p>If you email us, we receive your email address and the details you choose to share. We use your message to respond. See <a href="?page=contact">Contact us</a> for privacy questions.</p>
      </section>
    </>
  );
}

export function InfoPage({ page }) {
  return (
    <div className="landing info-page">
      <header className="info-header">
        <a className="info-brand" href={import.meta.env.BASE_URL} aria-label="First Take home"><BrandTitle wordmark /></a>
        <a className="info-home" href={`${import.meta.env.BASE_URL}studio`}>Back to First Take <span aria-hidden="true">↗</span></a>
      </header>
      <main className="info-content">
        <h1>{infoPages[page]}</h1>
        {page === 'help' && <Guide />}
        {page === 'contact' && <Contact />}
        {page === 'privacy' && <Privacy />}
      </main>
      <SiteFooter />
    </div>
  );
}
