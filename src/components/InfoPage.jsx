import { useState } from 'react';
import { BrandTitle } from './BrandTitle.jsx';
import { CoffeeDialog } from './CoffeeDialog.jsx';
import { SiteFooter } from './SiteFooter.jsx';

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
        <p>If you email us, we receive your email address and the details you choose to share. We use your message to respond. See <a href={`${import.meta.env.BASE_URL}#contact`}>Contact us</a> for privacy questions.</p>
      </section>
    </>
  );
}

export function InfoPage() {
  const [coffeeOpen, setCoffeeOpen] = useState(false);

  return (
    <div className="landing info-page">
      <header className="info-header">
        <a className="info-brand" href={import.meta.env.BASE_URL} aria-label="First Take home"><BrandTitle wordmark /></a>
        <a className="info-home" href={`${import.meta.env.BASE_URL}studio`}>Back to First Take <span aria-hidden="true">↗</span></a>
      </header>
      <main className="info-content">
        <h1>Privacy policy</h1>
        <Privacy />
      </main>
      <SiteFooter onOpenCoffee={() => setCoffeeOpen(true)} />
      <CoffeeDialog open={coffeeOpen} onClose={() => setCoffeeOpen(false)} />
    </div>
  );
}
