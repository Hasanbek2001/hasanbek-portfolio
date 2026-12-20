import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Download, Instagram, Mail, Menu, Phone, Send, X } from 'lucide-react';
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

const ABOUT_CONTENT = {
  uz: {
    title: 'Men haqimda',
    text: 'Turar joy va tijorat obyektlari uchun interyer, eksteryer dizayn hamda 3D vizualizatsiya bilan shug‘ullanaman. Rejalashtirish, yorug‘lik, materiallar va ishchi chizmalar (rabochka)ni bir tizimda uyg‘unlashtirib, g‘oyani tayyor natijaga olib chiqaman.',
    skills: [
      '3ds Max',
      'Corona Render',
      'AutoCAD',
      'Revit',
    ],
    cvLabel: 'CV yuklab olish',
  },
  ru: {
    title: 'Обо мне',
    text: 'Занимаюсь дизайном интерьеров, экстерьеров и 3D-визуализацией для жилых и коммерческих пространств. Объединяю планировки, свет, материалы и рабочую документацию в единую систему от концепции до реализации.',
    skills: [
      '3ds Max',
      'Corona Render',
      'AutoCAD',
      'Revit',
    ],
    cvLabel: 'Скачать CV',
  },
  en: {
    title: 'About',
    text: 'I focus on interior design, exterior architecture, and 3D visualization for residential and commercial spaces. I bring space planning, lighting, materials, and working drawings together from concept to delivery.',
    skills: [
      '3ds Max',
      'Corona Render',
      'AutoCAD',
      'Revit',
    ],
    cvLabel: 'Download CV',
  },
};

function useLang() {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'uz');
  useEffect(() => { localStorage.setItem('lang', lang); document.documentElement.lang = lang; }, [lang]);
  return [lang, setLang];
}

function pickLang(obj, field, lang, fallback) {
  const val = obj?.[`${field}_${lang}`];
  return (typeof val === 'string' && val.trim()) || fallback;
}

function pickServices(heroCfg, lang, fallback) {
  const raw = heroCfg?.[`services_${lang}`];
  if (!Array.isArray(raw) || !raw.length) return fallback;
  const cleaned = raw
    .map((item) =>
      Array.isArray(item)
        ? [String(item[0] || '').trim(), String(item[1] || '').trim()]
        : [String(item?.title || '').trim(), String(item?.text || '').trim()]
    )
    .filter(([title, text]) => title || text);
  return cleaned.length ? cleaned : fallback;
}

export default function App() {
  const [lang, setLang] = useLang();
  const t = T[lang];
  const [projects, setProjects] = useState(null);
  const [heroCfg, setHeroCfg] = useState(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState(false);
  const close = useCallback(() => setSelected(null), []);

  useEffect(() => {
    if (!supabase) { setProjects(SAMPLE); return; }

    supabase
      .from('projects')
      .select('*')
      .eq('published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) { setFailed(true); setProjects([]); }
        else setProjects(data.length ? data : SAMPLE);
      });

    supabase
      .from('hero_settings')
      .select('*')
      .eq('id', 'main')
      .maybeSingle()
      .then(({ data }) => { if (data) setHeroCfg(data); });
  }, []);

  const list = projects || [];
  const visible = useMemo(() => (filter === 'all' ? list : list.filter((p) => p.category === filter)), [list, filter]);
  const featured = list[0];
  const ids = ['projects', 'about', 'services', 'contact'];

  const aboutPreset = ABOUT_CONTENT[lang] || ABOUT_CONTENT.uz;

  const heroKicker = pickLang(heroCfg, 'kicker', lang, t.kicker);
  const heroTitle = pickLang(heroCfg, 'title', lang, t.heroTitle);
  const heroLead = pickLang(heroCfg, 'lead', lang, t.heroText);
  const heroCta = pickLang(heroCfg, 'cta', lang, t.cta);
  const heroQuote = pickLang(heroCfg, 'quote', lang, t.heroQuote || '');

  const aboutTitle = pickLang(heroCfg, 'about_title', lang, aboutPreset.title || t.aboutTitle);
  const aboutText = pickLang(heroCfg, 'about_text', lang, aboutPreset.text || t.aboutText);
  const aboutSkills = Array.isArray(heroCfg?.[`about_skills_${lang}`]) && heroCfg[`about_skills_${lang}`].length
    ? heroCfg[`about_skills_${lang}`]
    : aboutPreset.skills;
  const aboutPhoto = heroCfg?.about_photo_url?.trim() || SITE.aboutPhoto || '';
  const cvUrl = heroCfg?.cv_url?.trim() || SITE.cvUrl || '/cv.pdf';
  const cvLabel = pickLang(heroCfg, 'cv_label', lang, aboutPreset.cvLabel || t.downloadCv);

  const services = useMemo(() => pickServices(heroCfg, lang, t.services), [heroCfg, lang, t.services]);
  const contactTitle = pickLang(heroCfg, 'contact_title', lang, t.contactTitle);
  const contactText = pickLang(heroCfg, 'contact_text', lang, t.contactText);
  const contactEmail = heroCfg?.contact_email?.trim() || SITE.email;
  const contactPhone = heroCfg?.contact_phone?.trim() || SITE.phone;
  const contactTelegram = heroCfg?.contact_telegram?.trim() || SITE.telegram;
  const contactInstagram = heroCfg?.contact_instagram?.trim() || SITE.instagram;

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

  const mediaType = heroCfg?.media_type || 'image';
  const mediaUrl = heroCfg?.media_url?.trim() || '';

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
          <div className="hero-cover-media" aria-hidden="true">
            {mediaType === 'animation' ? (
              <div
                className="hero-cover-anim"
                style={heroCfg?.animation_css ? { background: heroCfg.animation_css } : undefined}
              />
            ) : mediaType === 'video' && mediaUrl ? (
              <video
                className="hero-cover-video"
                src={mediaUrl}
                autoPlay
                muted
                loop
                playsInline
              />
            ) : mediaUrl ? (
              <img className="hero-cover-image" src={mediaUrl} alt="" />
            ) : featured ? (
              <Cover project={featured} seed={0} />
            ) : null}
          </div>

          <div className="hero-text">
            <p className="kicker">{heroKicker}</p>
            <h1>{heroTitle}</h1>
            <p className="lead">{heroLead}</p>
            <a href="#projects" className="btn">{heroCta}</a>
          </div>

          {heroQuote && <p className="hero-quote">{heroQuote}</p>}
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
            {visible.map((p, i) => {
              const title = pickLang(p, 'title', lang, p.title);
              const location = pickLang(p, 'location', lang, p.location);

              return (
                <button className="card reveal" key={p.id} onClick={() => setSelected(p)}>
                  <div className="card-img"><Cover project={p} seed={i} /></div>
                  <div className="card-meta">
                    <div>
                      <h3>{title}</h3>
                      <span>{[t[p.category], location, p.year].filter(Boolean).join(' · ')}</span>
                    </div>
                    <ArrowUpRight size={22} aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
          {projects && !visible.length && !failed && <p className="status">{t.empty}</p>}
        </section>

        <section className="section about about-split reveal" id="about">
          <div className="about-media">
            {aboutPhoto ? (
              <img src={aboutPhoto} alt={SITE.name} className="about-photo" />
            ) : (
              <div className="about-photo placeholder" aria-hidden="true" />
            )}
          </div>
          <div className="about-content">
            <h2>{aboutTitle}</h2>
            <p className="lead">{aboutText}</p>
            {!!aboutSkills?.length && (
              <div className="about-skills" aria-label="Skills">
                {aboutSkills.map((skill) => (
                  <span className="about-skill" key={skill}>{skill}</span>
                ))}
              </div>
            )}
            {cvUrl && (
              <a href={cvUrl} download target="_blank" rel="noreferrer" className="btn about-cv-btn">
                <Download size={16} aria-hidden="true" />
                {cvLabel}
              </a>
            )}
          </div>
        </section>

        <section className="section reveal" id="services">
          <div className="section-head"><h2>{t.servicesTitle}</h2></div>
          <ul className="services">
            {services.map(([title, text], i) => <li key={`${title}-${i}`}><h3>{title}</h3><p>{text}</p></li>)}
          </ul>
        </section>

        <section className="section contact reveal" id="contact">
          <div><h2>{contactTitle}</h2><p className="lead">{contactText}</p></div>
          <div className="contact-links">
            <a href={`mailto:${contactEmail}`}><Mail size={18} />{contactEmail}</a>
            <a href={`tel:${contactPhone.replace(/[^+\d]/g, '')}`}><Phone size={18} />{contactPhone}</a>
            <a href={contactTelegram} target="_blank" rel="noreferrer"><Send size={18} />Telegram</a>
            <a href={contactInstagram} target="_blank" rel="noreferrer"><Instagram size={18} />Instagram</a>
          </div>
        </section>
      </main>

      <footer className="footer"><span>© {new Date().getFullYear()} {SITE.name}. {t.rights}.</span><a href="#top">{t.top}</a></footer>
      {selected && <ProjectModal project={selected} lang={lang} t={t} onClose={close} />}
    </>
  );
}