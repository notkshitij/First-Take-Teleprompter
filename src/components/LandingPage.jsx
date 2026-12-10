import { useRef, useState } from 'react';
import { BrandTitle } from './BrandTitle.jsx';
import { SiteFooter } from './SiteFooter.jsx';

export function LandingPage({ hasHistory, onOpenEditor }) {
  const videoRef = useRef(null);
  const [demoStarted, setDemoStarted] = useState(false);

  return (
    <main className="landing" aria-labelledby="landing-title">
      <div className="landing-top">
        <h1 className="landing-title" id="landing-title"><BrandTitle wordmark /></h1>
        <nav className="landing-nav" aria-label="First Take">
          <a href="?page=help">Help</a>
          <a className="studio-link" href={`${import.meta.env.BASE_URL}studio`}>Open studio <span aria-hidden="true">↗</span></a>
        </nav>
      </div>

      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h2 id="hero-title">Your script.<br />Your best take.</h2>
          <p>A teleprompter and recorder for founder intros, pitches, and scripted videos.</p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={onOpenEditor}>
              Paste your script <span aria-hidden="true">→</span>
            </button>
            {hasHistory && <button onClick={onOpenEditor}>Script history</button>}
          </div>
        </div>
        <div className="hero-visual">
          <img src={`${import.meta.env.BASE_URL}hero-creator-peach.jpg`} width="1672" height="941" alt="" />
        </div>
      </section>
      <section className="landing-demo" aria-labelledby="demo-title">
        <div className="landing-demo-heading">
          <h2 id="demo-title">See First Take in action.</h2>
          <p>From rehearsal to a video you can save.</p>
        </div>
        <div className="landing-film-frame">
          <video
            ref={videoRef}
            className="landing-film"
            controls
            playsInline
            preload="none"
            poster={`${import.meta.env.BASE_URL}first-take-demo.jpg`}
            width="1280"
            height="720"
            tabIndex={0}
            onPlay={() => setDemoStarted(true)}
            aria-label="First Take demo showing script rehearsal, camera recording, and video download"
          >
            <source src={`${import.meta.env.BASE_URL}first-take-demo.mp4`} type="video/mp4" />
            <a href={`${import.meta.env.BASE_URL}first-take-demo.mp4`}>Watch the First Take demo</a>
          </video>
          {!demoStarted && (
            <button
              className="landing-film-play"
              type="button"
              onClick={() => {
                const video = videoRef.current;
                video.focus();
                video.play().catch(() => setDemoStarted(true));
              }}
            >
              <span aria-hidden="true">▶</span> Play demo
            </button>
          )}
        </div>
      </section>

      <section className="landing-feedback" aria-labelledby="feedback-title">
        <div>
          <h2 id="feedback-title">How did your first take go?</h2>
          <p>Tell us what you recorded and what would make your next take easier.</p>
        </div>
        <a className="info-button" href="?page=contact">Share feedback <span aria-hidden="true">↗</span></a>
      </section>

      <SiteFooter />
    </main>
  );
}
