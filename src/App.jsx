import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Instagram, Mail, Menu, Phone, Send, X } from 'lucide-react';
import { supabase } from './lib/supabase';
import { LANGS, T } from './i18n';
import { SITE } from './config';
import { Cover } from './components/Media';
import ProjectModal from './components/ProjectModal';

const SAMPLE = [
  { id: 's1', title: 'Quiet Geometry', category: 'Interior', type: 'Residential', location: 'Tashkent', year: '2026', description: '' },
  { id: 's2', title: 'The Courtyard House', category: 'Exterior', type: 'Private residence', location: 'Tashkent', year: '2026', description: '' },
  { id: 's3', title: 'Light Apartment', category: 'Interior', type: 'Apartment', location: 'Samarkand', year: '2025', description: '' },
  { id: 's4', title: 'Garden Villa', category: 'Exterior', type: 'Villa', location: 'Tashkent', year: '2025', description: '' },
];

function useLang() {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'uz');
  useEffect(() => { localStorage.setItem('lang', lang); document.documentElement.lang = lang; }, [lang]);
  return [lang, setLang];
}

export default function App() {
  const [lang, setLang] = useLang();
  const t = T[lang];
  const [projects, setProjects] = useState(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState(false);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    if (!supabase) { setProjects(SAMPLE); return; }
    supabase.from('projects').select('*').eq('published', true).order('created_at', { ascending: false })
      .then(({ data, error }) => { if (error) { setFailed(true); setProjects([]); } else setProjects(data.length ? data : SAMPLE); });
  }, []);

  const list = projects || [];
  const visible = useMemo(() => (filter === 'all' ? list : list.filter((p) => p.category === filter)), [list, filter]);
  const featured = list[0];
  const ids = ['projects', 'about', 'services', 'contact'];

  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [filter, projects, lang]);

  return (
    <>
      <header className="header">
        <a href="#top" className="brand">{SITE.name}</a>
        <nav className={menu ? 'nav open' : 'nav'} aria-label="Main">
          {ids.map((id, i) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{t.nav[i]}</a>)}
          <div className="langs" role="group" aria-label="Language">
            {LANGS.map((l) => <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>)}
          </div>
        </nav>
        <button className="icon-btn menu-btn" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X size={20} /> : <Menu size={20} />}</button>
      </header>

      <main id="top">
        <section className="hero hero-cover reveal">
          {featured && (
            <div className="hero-cover-media" aria-hidden="true">
              <Cover project={featured} seed={0} />
            </div>
          )}

          <div className="hero-text">
            <p className="kicker">{t.kicker}</p>
            <h1>{t.heroTitle}</h1>
            <p className="lead">{t.heroText}</p>
            <a href="#projects" className="btn">{t.cta}</a>
          </div>

          {featured && (
            <button
              type="button"
              className="hero-open-btn"
              onClick={() => setSelected(featured)}
            >
              {featured.title}
              {[t[featured.category], featured.location].filter(Boolean).length
                ? ` — ${[t[featured.category], featured.location].filter(Boolean).join(' · ')}`
                : ''}
            </button>
          )}

          {t.heroQuote && <p className="hero-quote">{t.heroQuote}</p>}
        </section>

        <section className="section reveal" id="projects">
          <div className="section-head">
            <h2>{t.projectsTitle}</h2>
            <p>{t.projectsText}</p>
          </div>
          <div className="filters">
            {['all', 'Interior', 'Exterior'].map((f) => <button key={f} className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? t.all : t[f]}</button>)}
            <span className="count">{t.count(visible.length)}</span>
          </div>
          {failed && <p className="status">{t.loadError}</p>}
          <div className="grid">
            {visible.map((p, i) => (
              <button className="card reveal" key={p.id} onClick={() => setSelected(p)}>
                <div className="card-img"><Cover project={p} seed={i} /></div>
                <div className="card-meta">
                  <div><h3>{p.title}</h3><span>{[t[p.category], p.location, p.year].filter(Boolean).join(' · ')}</span></div>
                  <ArrowUpRight size={22} aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
          {projects && !visible.length && !failed && <p className="status">{t.empty}</p>}
        </section>

        <section className="section about reveal" id="about">
          <h2>{t.aboutTitle}</h2>
          <p className="lead">{t.aboutText}</p>
        </section>

        <section className="section reveal" id="services">
          <div className="section-head"><h2>{t.servicesTitle}</h2></div>
          <ul className="services">
            {t.services.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
          </ul>
        </section>

        <section className="section contact reveal" id="contact">
          <div><h2>{t.contactTitle}</h2><p className="lead">{t.contactText}</p></div>
          <div className="contact-links">
            <a href={`mailto:${SITE.email}`}><Mail size={18} />{SITE.email}</a>
            <a href={`tel:${SITE.phone.replace(/[^+\d]/g, '')}`}><Phone size={18} />{SITE.phone}</a>
            <a href={SITE.telegram} target="_blank" rel="noreferrer"><Send size={18} />Telegram</a>
            <a href={SITE.instagram} target="_blank" rel="noreferrer"><Instagram size={18} />Instagram</a>
          </div>
        </section>
      </main>

      <footer className="footer"><span>© {new Date().getFullYear()} {SITE.name}. {t.rights}.</span><a href="#top">{t.top}</a></footer>
      {selected && <ProjectModal project={selected} t={t} onClose={close} />}
    </>
  );
}