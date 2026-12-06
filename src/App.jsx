import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import useInteractionMotion from './useInteractionMotion.js';

const loadTypography = () => import('./typography.jsx');
const loadTargetCursor = () => import('./bits/TargetCursor.jsx');
const loadGlowCursor = () => import('./bits/GlowCursor.jsx');
const loadStaggeredMenu = () => import('./bits/StaggeredMenu.jsx');

export const heroSizes = '(max-width: 600px) 70vw, (max-width: 900px) 44vw, (max-width: 1500px) 38vw, 580px';

const sections = [
  ['about', 'About me'], ['what-i-do', 'What I do'], ['projects', 'Projects'],
  ['skills', 'Skills'], ['contact', 'Contact']
];

const projects = [
  ['sebasty', 'Brand', 'Sebasty', 'Clothing brand built around the phrase “Be Unique”.'],
  ['drone-show', 'Events', 'Bionic Butterfly Drone Show', 'Drone shows for weddings and events.'],
  ['endurance', 'Sport', 'Sport & ultramarathon initiatives', 'Initiatives centered on sport and ultramarathon running.'],
  ['commerce', 'Commerce', 'Digital commerce & online shops', 'Projects in digital commerce and online retail.']
];

const services = [
  ['Entrepreneurship', 'sebasty'], ['Sport & Endurance', 'endurance'],
  ['Media & Marketing', 'skills'], ['Creative Projects', 'drone-show']
];

const skills = ['SMM', 'Meta Ads', 'Canva', 'CapCut', 'Content creation', 'Mobile videography', 'Project development', 'Communication', 'Negotiation'];
const instagramHandle = 'ssbasty';

const portraits = {
  hero: [1414, 2000, 'Full-body black-and-white halftone portrait of Alisher wearing striped pants'],
  about: [468, 652, 'Halftone portrait of Alisher in a hat with a hand near his chest'],
  services: [440, 652, 'Side-profile halftone portrait of Alisher gesturing toward the work links'],
  projects: [491, 652, 'Halftone portrait of Alisher wearing a wide-brim hat']
};

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const pointerQuery = '(hover: hover) and (pointer: fine)';
const mobileQuery = '(max-width: 600px)';
const accent = '#ff593f';
const noMotionOnServer = () => false;

function subscribeToMotion(onChange) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function motionIsAllowed() {
  return !window.matchMedia(reducedMotionQuery).matches;
}

function subscribeToPointer(onChange) {
  const media = window.matchMedia(pointerQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function hasFinePointer() {
  return window.matchMedia(pointerQuery).matches;
}

function subscribeToMobile(onChange) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function isMobileViewport() {
  return window.matchMedia(mobileQuery).matches;
}

function useEnhancement(load, enabled, afterPaint = false) {
  const [module, setModule] = useState(null);
  useEffect(() => {
    if (!enabled || module) return;
    let active = true;
    let frame = 0;
    let idle = 0;
    const start = () => load().then(value => {
      if (active) setModule(value);
    }, () => {});
    if (afterPaint) {
      frame = requestAnimationFrame(() => {
        if ('requestIdleCallback' in window) idle = window.requestIdleCallback(start, { timeout: 700 });
        else frame = requestAnimationFrame(start);
      });
    } else start();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [load, enabled, afterPaint, module]);
  return enabled ? module : null;
}

function canRunGlow() {
  const { connection, deviceMemory, hardwareConcurrency } = navigator;
  return !connection?.saveData && (!deviceMemory || deviceMemory > 4) && (!hardwareConcurrency || hardwareConcurrency > 4);
}

function Portrait({ name, sources }) {
  const [width, height, alt] = portraits[name];
  const { src, webp } = sources[name];
  const hero = name === 'hero';
  return <picture data-portrait={name} className={`portrait portrait--${name}`}>
    {webp && <source type="image/webp" srcSet={webp} sizes={hero ? heroSizes : undefined} />}
    <img src={src} width={width} height={height} alt={alt} decoding="async"
      loading={hero ? 'eager' : 'lazy'} fetchPriority={hero ? 'high' : undefined} />
  </picture>;
}

function SectionTitle({ number, title, SplitText }) {
  return (
    <div className="section-heading">
      <span className="section-number" aria-hidden="true">0{number} /</span>
      <h2>
        {SplitText ? <SplitText tag="span" className="section-split" text={title} splitType="words"
          textAlign="left" delay={85} duration={0.88} rootMargin="0px" effect="rise" /> : title}
      </h2>
    </div>
  );
}

function RevealText({ children, className, ScrollReveal }) {
  return ScrollReveal ? (
    <ScrollReveal tag="p" containerClassName={className} textClassName="reading-text" mode="scrub"
      baseOpacity={0.55} baseRotation={0} enableBlur={false} wordAnimationEnd="center 55%"
      rotationEnd="center 55%" smoothing={0.3} stagger={0.06}>{children}</ScrollReveal>
  ) : <p className={className}>{children}</p>;
}

const heroFrom = { opacity: 1, y: 14 };
const heroTo = { opacity: 1, y: 0 };

function Hero({ sources, motion, SplitText }) {
  const artwork = useRef(null);

  useEffect(() => {
    if (!motion || !window.matchMedia(pointerQuery).matches) return;
    const art = artwork.current;
    const area = art.closest('.hero');
    let frame = 0;

    function move(event) {
      const bounds = area.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        art.style.setProperty('--pointer-x', `${(x * 26).toFixed(1)}px`);
        art.style.setProperty('--pointer-y', `${(y * 20).toFixed(1)}px`);
      });
    }

    function reset() {
      cancelAnimationFrame(frame);
      art.style.removeProperty('--pointer-x');
      art.style.removeProperty('--pointer-y');
    }

    area.addEventListener('pointermove', move, { passive: true });
    area.addEventListener('pointerleave', reset);
    return () => {
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', reset);
      reset();
    };
  }, [motion]);

  return (
    <section className="hero shell" aria-labelledby="hero-title">
      <div className="hero-meta type-label"><span><i className="status-dot" aria-hidden="true" />Independent / multidisciplinary</span><span>Tajikistan</span></div>
      <div className="hero-main">
        <div className="hero-artwork" ref={artwork}>
          <div className="hero-field" aria-hidden="true" />
          <Portrait name="hero" sources={sources} />
        </div>
        <div className="hero-wordmark">
          <h1 id="hero-title">
            {SplitText ? <SplitText tag="span" text="SEBASTY" splitType="chars" textAlign="left" delay={48}
              duration={0.72} from={heroFrom} to={heroTo} rootMargin="0px" hoverEffect="lift" /> : 'SEBASTY'}
          </h1>
          <div className="hero-sub"><p>special portfolio</p><p>rakhmatov alisher</p></div>
        </div>
      </div>
      <div className="hero-bottom type-label">
        <span>Portfolio / Alisher Rakhmatov</span>
        <a href="#about" className="cursor-target">Scroll to explore <span aria-hidden="true">↓</span></a>
      </div>
    </section>
  );
}

export default function App({ sources }) {
  const motion = useSyncExternalStore(subscribeToMotion, motionIsAllowed, noMotionOnServer);
  const finePointer = useSyncExternalStore(subscribeToPointer, hasFinePointer, noMotionOnServer);
  const mobile = useSyncExternalStore(subscribeToMobile, isMobileViewport, noMotionOnServer);
  const page = useRef(null);
  useInteractionMotion(page, motion);
  const progress = useRef(null);
  const [currentSection, setCurrentSection] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nativeMenuOpen, setNativeMenuOpen] = useState(false);
  const [glowRequested, setGlowRequested] = useState(false);
  const [glowSlow, setGlowSlow] = useState(false);
  const typography = useEnhancement(loadTypography, motion, true);
  const { SplitText, ScrollReveal } = typography || {};
  const TargetCursor = useEnhancement(loadTargetCursor, motion && finePointer, true)?.default;
  const GlowCursor = useEnhancement(loadGlowCursor, motion && finePointer && glowRequested && !glowSlow, true)?.default;
  const StaggeredMenu = useEnhancement(loadStaggeredMenu, motion && mobile)?.default;
  const staggeredMenu = Boolean(StaggeredMenu) && !nativeMenuOpen;
  const overlayOpen = staggeredMenu && menuOpen;

  useEffect(() => {
    if (!motion || !finePointer || glowRequested || !canRunGlow()) return;
    const startGlow = () => setGlowRequested(true);
    window.addEventListener('pointermove', startGlow, { once: true, passive: true });
    return () => window.removeEventListener('pointermove', startGlow);
  }, [motion, finePointer, glowRequested]);

  useEffect(() => {
    if (!staggeredMenu) setMenuOpen(false);
  }, [staggeredMenu]);

  useEffect(() => {
    const destinations = sections.map(([id]) => document.getElementById(id));
    const header = page.current.querySelector('.site-header');
    let frame = 0;

    function update() {
      frame = 0;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      const amount = distance > 0 ? Math.min(1, window.scrollY / distance) : 0;
      progress.current.style.transform = `scaleX(${amount})`;
      const top = header.getBoundingClientRect().bottom + 45;
      const active = destinations.findLast(section => section.getBoundingClientRect().top < top);
      setCurrentSection(amount > 0.995 ? 'contact' : active?.id ?? null);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const layout = new ResizeObserver(schedule);
    layout.observe(page.current);
    schedule();
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      layout.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!motion || !('IntersectionObserver' in window)) return;
    const items = [...page.current.querySelectorAll('[data-reveal]')];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove('reveal-pending');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });

    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight * 0.96) continue;
      item.classList.add('reveal-pending');
      observer.observe(item);
    }
    return () => {
      observer.disconnect();
      items.forEach(item => item.classList.remove('reveal-pending'));
    };
  }, [motion]);

  const navigation = sections.map(([id, label]) => <a key={id} className="cursor-target" href={`#${id}`}
    aria-current={currentSection === id ? 'location' : undefined}>{label}</a>);

  return (
    <div className="site" ref={page} data-motion={motion ? 'full' : 'reduced'}>
      {TargetCursor && <TargetCursor cursorColor={accent} cursorColorOnTarget={accent} size={32}
        cornerSize={9} thickness={1.5} padding={6} spinDuration={0} blendMode="normal" showLabel={false} />}
      {GlowCursor && <GlowCursor className="site-glow" aria-hidden="true"
        color={accent} secondaryColor="#8a3024" intensity={1} trailWidth={3.8} linger={0.95}
        glow={1} hotspot={0.55} clickBurst={false} quality="low" pressureSteps={10} maxDevicePixelRatio={0.8}
        onSlow={() => setGlowSlow(true)} />}
      <a className="skip-link" href="#main" inert={overlayOpen}>Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <a className="brand cursor-target" href="#top" aria-label="SEBASTY, back to top">SEBASTY<span>.</span></a>
          <nav className="nav desktop-nav" aria-label="Main navigation">{navigation}</nav>
          {staggeredMenu ? <StaggeredMenu className="site-staggered" isFixed logoUrl={null}
            items={sections.map(([id, label]) => ({ label, link: `#${id}`, current: currentSection === id }))}
            colors={['#8a3024', accent]} accentColor={accent} menuButtonColor="#f1eee8" openMenuButtonColor="#f1eee8"
            displaySocials={false} displayItemNumbering={false} changeMenuColorOnOpen={false}
            onMenuOpen={() => setMenuOpen(true)} onMenuClose={() => setMenuOpen(false)} /> : <details className="mobile-menu"
              onToggle={event => setNativeMenuOpen(event.currentTarget.open)} onClick={event => {
            if (event.target.closest('a')) event.currentTarget.open = false;
          }} onKeyDown={event => {
            if (event.key !== 'Escape' || !event.currentTarget.open) return;
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary').focus();
          }}>
            <summary>Menu <span aria-hidden="true" /></summary>
            <nav className="nav" aria-label="Main navigation">{navigation}</nav>
          </details>}
        </div>
        <div className="page-progress" ref={progress} aria-hidden="true" />
      </header>

      <main id="main" inert={overlayOpen}>
        <Hero sources={sources} motion={motion} SplitText={SplitText} />

        <section className="section" id="about" aria-label="About me">
          <div className="shell">
            <SectionTitle number={1} title="ABOUT ME" SplitText={SplitText} />
            <div className="about-grid">
              <figure className="photo photo--about" data-reveal>
                <Portrait name="about" sources={sources} />
                <figcaption className="type-label">Portrait / 01</figcaption>
              </figure>
              <div className="about-copy">
                <p className="type-label">The person behind the work</p>
                <RevealText className="lead" ScrollReveal={ScrollReveal}>Alisher Rakhmatov is an entrepreneur, athlete, and content creator from Tajikistan.</RevealText>
                <p className="body-copy" data-reveal>Building projects across sport, business, and media — bringing curiosity, discipline, and a creative point of view to each one.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="what-i-do" aria-label="What I do">
          <div className="shell">
            <SectionTitle number={2} title="WHAT I DO" SplitText={SplitText} />
            <div className="services-grid">
              <nav className="service-list" aria-label="Explore the work">
                {services.map(([title, id], index) => <a className="service-link cursor-target" href={`#${id}`} key={title}
                  data-reveal style={{ '--reveal-delay': `${index * 55}ms` }}>
                  <span className="type-label" aria-hidden="true">0{index + 1}</span>
                  <strong>{title}</strong><span className="arrow diagonal-arrow" aria-hidden="true" />
                </a>)}
              </nav>
              <figure className="photo photo--services" data-reveal>
                <Portrait name="services" sources={sources} />
                <figcaption className="type-label">Perspective / 02</figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="section" id="projects" aria-label="Selected projects">
          <div className="shell">
            <SectionTitle number={3} title="SELECTED PROJECTS" SplitText={SplitText} />
            <div className="projects-grid">
              {projects.map(([id, category, title, description], index) => <article className="project" id={id} key={id}
                data-reveal style={{ '--reveal-delay': `${(index % 2) * 105}ms` }}>
                <p className="type-label project-label">0{index + 1} / {category}</p>
                <div><h3>{title}</h3><p className="project-description">{description}</p></div>
              </article>)}
            </div>
            <div className="projects-bottom">
              <p data-reveal>Across ideas, disciplines, and ways of making.</p>
              <figure className="photo photo--projects" data-reveal><Portrait name="projects" sources={sources} /></figure>
            </div>
          </div>
        </section>

        <section className="section" id="skills" aria-label="Skills and vision">
          <div className="shell">
            <SectionTitle number={4} title="SKILLS & VISION" SplitText={SplitText} />
            <div className="vision-grid">
              <div data-reveal>
                <p className="type-label">Capabilities</p>
                <ul className="skills" role="list">{skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
              </div>
              <div>
                <p className="type-label">Looking forward</p>
                <RevealText className="vision-copy" ScrollReveal={ScrollReveal}>To create meaningful projects and represent Tajikistan.</RevealText>
              </div>
            </div>
          </div>
        </section>

        <section className="section contact" id="contact" aria-label="Contact">
          <div className="shell">
            <SectionTitle number={5} title="CONTACT" SplitText={SplitText} />
            <p className="type-label">Collaboration / partnership inquiries</p>
            <a className="contact-link cursor-target" href={`https://www.instagram.com/${instagramHandle}/`} target="_blank"
              aria-label={`Instagram @${instagramHandle}, opens in a new tab`} rel="noopener noreferrer" data-reveal>
              <span><span className="contact-platform">Instagram</span><strong>{`@${instagramHandle}`}</strong></span>
              <span className="contact-arrow diagonal-arrow" aria-hidden="true" />
            </a>
            <p className="contact-detail">Based in Tajikistan</p>
          </div>
        </section>
      </main>

      <footer className="site-footer" inert={overlayOpen}><div className="shell footer-inner type-label">
        <span>SEBASTY / Rakhmatov Alisher</span><a href="#top" className="cursor-target">Back to top <span aria-hidden="true">↑</span></a>
      </div></footer>
    </div>
  );
}
