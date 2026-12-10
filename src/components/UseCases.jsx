import { useEffect, useRef, useState } from 'react';

const platforms = [
  ['Y Combinator', 'ycombinator'],
  ['Techstars', null],
  ['Product Hunt', 'producthunt'],
  ['Kickstarter', 'kickstarter'],
  ['YouTube', 'youtube'],
  ['Instagram', 'instagram'],
  ['Facebook', 'facebook'],
];

function PlatformLogos({ duplicate = false }) {
  return (
    <ul className="platform-row" data-duplicate={duplicate} aria-hidden={duplicate || undefined}>
      {platforms.map(([name, icon], index) => (
        <li key={name} style={{ '--platform-delay': `${index * 65}ms` }}>
          {icon && <img src={`${import.meta.env.BASE_URL}platforms/${icon}.svg`} width="24" height="24" alt="" />}
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}

export function UseCases() {
  const sectionRef = useRef(null);
  const [revealed, setRevealed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setRevealed(true);
      observer.disconnect();
    });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="landing-use-cases" ref={sectionRef} aria-label="Where to use First Take">
      <div className="platform-strip" data-revealed={revealed} tabIndex={0}>
        <div className="platform-track" data-paused={paused}>
          <PlatformLogos />
          <PlatformLogos duplicate />
        </div>
      </div>
      <button
        type="button"
        className="platform-motion-toggle"
        aria-label={paused ? 'Play platform animation' : 'Pause platform animation'}
        onClick={() => setPaused(!paused)}
      >
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
    </section>
  );
}
