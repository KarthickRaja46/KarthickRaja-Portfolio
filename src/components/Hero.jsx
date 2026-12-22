import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { LuArrowDownRight, LuArrowUpRight, LuChartColumn, LuFileText, LuSparkles } from 'react-icons/lu';
import { FaGithub, FaLinkedinIn } from 'react-icons/fa6';
import { hero, profile } from '../data/content';
import { rich } from '../lib/rich';
import { useIntroDone } from '../lib/intro';
import Counter from './ui/Counter';
import { EASE } from './ui/Reveal';
import './Hero.css';

const HIDDEN = { opacity: 0, y: 24, filter: 'blur(10px)' };
const SHOWN = { opacity: 1, y: 0, filter: 'blur(0px)' };

// Entrance animations hold until the intro curtain lifts.
const fadeUp = (ready, delay) => ({
  initial: HIDDEN,
  animate: ready ? SHOWN : HIDDEN,
  transition: { duration: 1, ease: EASE, delay },
});

export default function Hero() {
  const ready = useIntroDone();

  return (
    <section id="home" className="hero">
      <div className="container hero__grid">
        <div className="hero__copy">
          <h1 className="hero__title">
            {[profile.firstName, profile.lastName].map((word, i) => (
              <span className="hero__line" key={word}>
                <motion.span
                  className={`hero__word ${i === 1 ? 'text-iris' : 'sheen'}`}
                  initial={{ y: '105%', rotate: 4 }}
                  animate={ready ? { y: '0%', rotate: 0 } : undefined}
                  transition={{ duration: 1.2, ease: EASE, delay: 0.2 + i * 0.12 }}
                >
                  {word}
                </motion.span>{' '}
              </span>
            ))}
          </h1>

          <motion.p className="hero__role" {...fadeUp(ready, 0.5)}>
            {profile.role}
          </motion.p>

          <motion.div {...fadeUp(ready, 0.6)}>
            <RotatingPhrase phrases={hero.rotatingPhrases} />
          </motion.div>

          <motion.p className="hero__tagline" {...fadeUp(ready, 0.7)}>
            {rich(hero.tagline)}
          </motion.p>

          <motion.div className="hero__actions" {...fadeUp(ready, 0.8)}>
            <a href="#contact" className="btn btn--gold">
              Get in touch <LuArrowUpRight aria-hidden="true" />
            </a>
            {profile.resumes.map((cv) => (
              <a key={cv.href} href={cv.href} className="btn btn--glass" target="_blank" rel="noopener noreferrer">
                <LuFileText aria-hidden="true" /> {cv.label}
              </a>
            ))}
            <a href={profile.linkedin} className="icon-btn" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile">
              <FaLinkedinIn aria-hidden="true" />
            </a>
            <a href={profile.github} className="icon-btn" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
              <FaGithub aria-hidden="true" />
            </a>
          </motion.div>

          <motion.dl className="hero__stats" {...fadeUp(ready, 0.9)}>
            {hero.stats.map((stat) => (
              <div className="glass hero__stat" key={stat.label}>
                <dt className="label">{stat.label}</dt>
                <dd>
                  <Counter {...stat} />
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <HeroVisual />
      </div>

      <motion.a
        href="#about"
        className="hero__scroll"
        aria-label="Scroll to About section"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : undefined}
        transition={{ delay: 1.6, duration: 1 }}
      >
        <span className="hero__mouse" aria-hidden="true">
          <span />
        </span>
      </motion.a>
    </section>
  );
}

function RotatingPhrase({ phrases }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % phrases.length), 3000);
    return () => clearInterval(id);
  }, [phrases.length, reduceMotion]);

  return (
    <p className="hero__rotator">
      <span className="hero__rotator-label">
        <LuSparkles aria-hidden="true" /> Focused on
      </span>
      <span className="hero__rotator-window">
        {/* Invisible copies reserve the width of the longest phrase, so the pill never jumps. */}
        {phrases.map((phrase) => (
          <span className="hero__rotator-ghost" aria-hidden="true" key={phrase}>
            {phrase}
          </span>
        ))}
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={phrases[index]}
            className="hero__rotator-phrase"
            initial={{ y: '110%', opacity: 0, filter: 'blur(6px)' }}
            animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: '-110%', opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            {phrases[index]}
          </motion.span>
        </AnimatePresence>
      </span>
    </p>
  );
}

// Bar heights (as a share of the frame) for the chart behind the portrait; the outer bars
// stay tall so they show beside the shoulders.
const BARS = [0.62, 0.48, 0.71, 0.36, 0.28, 0.33, 0.44, 0.66, 0.53, 0.74];

function HeroVisual() {
  const ref = useRef(null);
  const ready = useIntroDone();
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 80, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 80, damping: 18, mass: 0.6 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-9, 9]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const nearX = useTransform(sx, [-0.5, 0.5], [-26, 26]);
  const nearY = useTransform(sy, [-0.5, 0.5], [-18, 18]);
  const farX = useTransform(sx, [-0.5, 0.5], [14, -14]);
  const farY = useTransform(sy, [-0.5, 0.5], [12, -12]);

  function handleMove(e) {
    if (reduceMotion || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleLeave() {
    px.set(0);
    py.set(0);
  }

  const pop = (delay) => ({
    initial: { opacity: 0, scale: 0.8, filter: 'blur(8px)' },
    animate: ready ? { opacity: 1, scale: 1, filter: 'blur(0px)' } : undefined,
    transition: { duration: 0.9, ease: EASE, delay },
  });

  return (
    <motion.div
      ref={ref}
      className="hero-visual"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      initial={{ opacity: 0, y: 40 }}
      animate={ready ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 1.4, ease: EASE, delay: 0.3 }}
    >
      <div className="hero-visual__halo" aria-hidden="true" />
      <div className="orbit orbit--outer" aria-hidden="true">
        <span />
      </div>
      <div className="orbit orbit--inner" aria-hidden="true">
        <span />
      </div>

      <motion.div className="glass portrait" style={{ rotateX, rotateY }}>
        <span className="beam" aria-hidden="true" />
        {/* Live backdrop: aurora, data grid, a rim of light behind the head and a chart drawing itself. */}
        <div className="portrait__frame" aria-hidden="true">
          <span className="portrait__aurora" />
          <span className="portrait__grid" />
          <span className="portrait__halo" />
          <svg className="portrait__spark" viewBox="0 0 100 60" preserveAspectRatio="none">
            <polyline points="0,50 9,44 18,47 27,34 36,38 45,26 54,30 63,17 72,22 81,11 90,15 100,6" />
          </svg>
          <span className="portrait__bars">
            {BARS.map((h, i) => (
              <i key={i} style={{ '--h': h, '--d': `${i * -0.37}s` }} />
            ))}
          </span>
        </div>
        {/* The cut-out sits on a raised layer and rises above the frame's top edge (the "pop-out"). */}
        <div className="portrait__pop">
          <img
            src={profile.portraitCutout}
            alt={profile.portraitAlt}
            width="720"
            height="1101"
            fetchPriority="high"
            decoding="async"
          />
        </div>
      </motion.div>

      <motion.a href="#projects" className="seal" aria-label="View selected projects" style={{ x: farX, y: farY }} {...pop(1.1)}>
        <svg viewBox="0 0 120 120" className="seal__text" aria-hidden="true">
          <defs>
            <path id="seal-circle" d="M60,60 m-45,0 a45,45 0 1,1 90,0 a45,45 0 1,1 -90,0" />
          </defs>
          <text>
            <textPath href="#seal-circle">View selected work • View selected work •</textPath>
          </text>
        </svg>
        <span className="seal__core">
          <LuArrowDownRight aria-hidden="true" />
        </span>
      </motion.a>

      <motion.div className="float float--badge" style={{ x: nearX, y: nearY }} {...pop(1.55)}>
        <div className="glass float-chip">
          <span className="float-chip__icon" aria-hidden="true">
            <LuChartColumn />
          </span>
          {hero.badge}
        </div>
      </motion.div>
    </motion.div>
  );
}
