import { useEffect, useRef, useState } from 'react';
import { BrandTitle } from './BrandTitle.jsx';
import { Guide } from './Guide.jsx';
import { SiteFooter } from './SiteFooter.jsx';
import { UseCases } from './UseCases.jsx';

const SPLASH_SEEN_KEY = 'first-take.splash-seen';
const scrollSections = new Set(['contact', 'how-to-use']);

function clearSectionHash() {
  if (!window.location.hash) return;
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', pathname + search);
}

function handleSectionLink(event) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest('a[href]');
  if (!link || link.target || link.origin !== window.location.origin || link.pathname !== window.location.pathname) return;

  const sectionId = link.hash.slice(1);
  if (!scrollSections.has(sectionId)) return;

  const section = document.getElementById(sectionId);
  if (!section) return;

  event.preventDefault();
  clearSectionHash();
  section.focus({ preventScroll: true });
  section.scrollIntoView();
}

const useCaseCards = [
  { name: 'Manish Kumar', description: 'Slow the script down to give your opening line room to breathe.' },
  { name: 'Harsh Agrawal', description: 'Use speaker colors to see whose line is next in a two-person video.' },
  { name: 'Harleen Kaur', description: 'Rehearse with the camera off to find the right places to pause.' },
];

function shouldShowSplash() {
  if (window.location.hash || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  try {
    return sessionStorage.getItem(SPLASH_SEEN_KEY) !== 'true';
  } catch {
    return true;
  }
}

function LandingSplash() {
  return (
    <div className="landing-splash" aria-hidden="true">
      <img
        className="landing-splash-logo"
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        width="72"
        height="72"
        alt=""
      />
      <span className="landing-splash-wordmark">
        {Array.from('first.take', (character, index) => (
          <span key={index} style={{ '--character-delay': `${index * 50}ms` }}>
            {character}
          </span>
        ))}
      </span>
    </div>
  );
}

export function LandingPage({ hasHistory, onOpenEditor }) {
  const videoRef = useRef(null);
  const [demoStarted, setDemoStarted] = useState(false);
  const [showSplash, setShowSplash] = useState(shouldShowSplash);

  useEffect(() => {
    if (!showSplash) return;

    try {
      sessionStorage.setItem(SPLASH_SEEN_KEY, 'true');
    } catch {
      // The intro can still finish when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => setShowSplash(false), 1600);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (!anchor) return;
    const section = document.getElementById(anchor);
    if (!section) return;

    if (scrollSections.has(anchor)) clearSectionHash();
    section.scrollIntoView();
  }, []);

  return (
    <>
      {showSplash && <LandingSplash />}
      <main className="landing" aria-labelledby="landing-title" inert={showSplash} onClick={handleSectionLink}>
        <div className="landing-top">
          <h1 className="landing-title" id="landing-title"><BrandTitle wordmark /></h1>
          <nav className="landing-nav" aria-label="First Take">
            <a href="#contact">Help</a>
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
        <UseCases />

        <section className="landing-reviews" aria-labelledby="reviews-title">
          <h2 id="reviews-title">A few ways to use First Take</h2>
          <ul className="review-grid">
            {useCaseCards.map(({ name, description }) => (
              <li className="review-card" key={name}>
                <p>{description}</p>
                <div className="review-profile">
                  <span className="review-avatar" aria-hidden="true" />
                  <strong>{name}</strong>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Guide />

        <section className="landing-contact" id="contact" aria-labelledby="contact-title" tabIndex={-1}>
          <div>
            <h2 id="contact-title">Contact us</h2>
            <p>Need help recording or want to share feedback? Email Fuudr at <a href="mailto:solvers.real@gmail.com">solvers.real@gmail.com</a>.</p>
          </div>
          <a className="info-button" href="mailto:solvers.real@gmail.com?subject=First%20Take%20support">
            Write an email <span aria-hidden="true">↗</span>
          </a>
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
          <a className="info-button" href="#contact">Share feedback <span aria-hidden="true">↗</span></a>
        </section>

        <SiteFooter />
      </main>
    </>
  );
}
