import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Media, Placeholder } from '../components/Media';
import { prepareImage, safeUrl } from '../lib/media';

const MAX = 50 * 1024 * 1024;
const blank = () => ({ title: '', category: 'Interior', type: '', location: '', year: String(new Date().getFullYear()), description: '', cover_url: '', gallery_urls: [], video_url: '', animation_url: '', published: false });

const blankSettings = () => ({
  id: 'main',
  media_type: 'image',
  media_url: '',
  animation_css: '',
  kicker_uz: '', kicker_ru: '', kicker_en: '',
  title_uz: '', title_ru: '', title_en: '',
  lead_uz: '', lead_ru: '', lead_en: '',
  cta_uz: '', cta_ru: '', cta_en: '',
  quote_uz: '', quote_ru: '', quote_en: '',
  about_title_uz: '', about_title_ru: '', about_title_en: '',
  about_text_uz: '', about_text_ru: '', about_text_en: '',
  about_photo_url: '',
  cv_url: '',
  cv_label_uz: '', cv_label_ru: '', cv_label_en: '',
  services_uz: [], services_ru: [], services_en: [],
  contact_title_uz: '', contact_title_ru: '', contact_title_en: '',
  contact_text_uz: '', contact_text_ru: '', contact_text_en: '',
  contact_email: '', contact_phone: '', contact_telegram: '', contact_instagram: '',
});

function normalizeServices(val) {
  if (!Array.isArray(val)) return [];
  return val.map((item) => Array.isArray(item) ? [item[0] || '', item[1] || ''] : [item?.title || '', item?.text || '']);
}

async function uploadFile(file, folder, { isImage = true } = {}) {
  const f = isImage ? await prepareImage(file) : file;
  if (f.size > MAX) throw new Error(`"${file.name}" juda katta (eng ko‘pi bilan 50 MB).`);
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('project-media').upload(path, f, { contentType: f.type || 'application/octet-stream', cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('project-media').getPublicUrl(path).data.publicUrl;
}

async function upload(file, folder) {
  return uploadFile(file, folder, { isImage: true });
}

function Editor({ initial, onDone }) {
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));

  async function pick(files, folder, apply) {
    setErr(''); setBusy(true);
    try {
      for (const file of files) { setMsg(`Yuklanmoqda: ${file.name}`); apply(await upload(file, folder)); }
      setMsg('Yuklandi. Oxirida “Saqlash” tugmasini bosing.');
    } catch (e) { setErr(e.message || 'Yuklab bo‘lmadi'); setMsg(''); }
    setBusy(false);
  }
  const move = (i, d) => setF((o) => { const g = [...o.gallery_urls]; const j = i + d; if (j < 0 || j >= g.length) return o; [g[i], g[j]] = [g[j], g[i]]; return { ...o, gallery_urls: g }; });

  async function save(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const { id, created_at, updated_at, ...payload } = f;
    const res = id ? await supabase.from('projects').update(payload).eq('id', id) : await supabase.from('projects').insert(payload);
    setBusy(false);
    if (res.error) setErr(res.error.message); else onDone('Loyiha saqlandi.');
  }

  return (
    <form className="editor" onSubmit={save}>
      <div className="row"><h2>{f.id ? 'Loyihani tahrirlash' : 'Yangi loyiha'}</h2><button type="button" className="btn ghost" onClick={() => onDone()}>Bekor qilish</button></div>
      <div className="fields">
        <label className="wide">Loyiha nomi *<input required value={f.title} onChange={(e) => set('title', e.target.value)} /></label>
        <label>Turi<select value={f.category} onChange={(e) => set('category', e.target.value)}><option value="Interior">Interyer</option><option value="Exterior">Eksteryer</option></select></label>
        <label>Obyekt turi<input value={f.type || ''} onChange={(e) => set('type', e.target.value)} placeholder="Kvartira, villa, ofis…" /></label>
        <label>Joylashuvi<input value={f.location || ''} onChange={(e) => set('location', e.target.value)} placeholder="Toshkent" /></label>
        <label>Yil<input value={f.year || ''} onChange={(e) => set('year', e.target.value)} /></label>
        <label className="wide">Loyiha haqida ma’lumot<textarea rows="6" value={f.description || ''} onChange={(e) => set('description', e.target.value)} /></label>

        <div className="wide box"><b>Asosiy rasm (cover)</b>
          {safeUrl(f.cover_url) && <div className="thumb"><Media url={f.cover_url} /></div>}
          <input type="file" accept="image/*" disabled={busy} onChange={(e) => pick([...e.target.files], 'covers', (u) => set('cover_url', u))} />
        </div>

        <div className="wide box"><b>Galereya (rasm, GIF, video)</b>
          <div className="thumbs">
            {f.gallery_urls.map((u, i) => (
              <div className="thumb" key={u}>
                <Media url={u} />
                <div className="thumb-actions">
                  <button type="button" onClick={() => move(i, -1)} aria-label="Oldinga"><ChevronLeft size={15} /></button>
                  <button type="button" onClick={() => move(i, 1)} aria-label="Orqaga"><ChevronRight size={15} /></button>
                  <button type="button" onClick={() => set('gallery_urls', f.gallery_urls.filter((x) => x !== u))} aria-label="Olib tashlash"><X size={15} /></button>
                </div>
              </div>
            ))}
          </div>
          <input type="file" accept="image/*,video/*" multiple disabled={busy} onChange={(e) => pick([...e.target.files], 'gallery', (u) => setF((o) => ({ ...o, gallery_urls: [...o.gallery_urls, u] })))} />
        </div>

        <div className="wide box"><b>Video</b><small>Fayl yuklang yoki YouTube / Vimeo havolasini qo‘ying.</small>
          <input type="file" accept="video/*" disabled={busy} onChange={(e) => pick([...e.target.files], 'videos', (u) => set('video_url', u))} />
          <input value={f.video_url || ''} onChange={(e) => set('video_url', e.target.value.trim())} placeholder="https://youtu.be/…" />
        </div>

        <div className="wide box"><b>Animatsiya (GIF yoki qisqa video, avtomatik takrorlanadi)</b>
          {safeUrl(f.animation_url) && <div className="thumb"><Media url={f.animation_url} loop /></div>}
          <input type="file" accept="image/gif,video/*" disabled={busy} onChange={(e) => pick([...e.target.files], 'animations', (u) => set('animation_url', u))} />
          {f.animation_url && <button type="button" className="btn ghost sm" onClick={() => set('animation_url', '')}>Olib tashlash</button>}
        </div>
      </div>
      <label className="check"><input type="checkbox" checked={f.published} onChange={(e) => set('published', e.target.checked)} /> Saytda ko‘rsatish (nashr qilish)</label>
      {msg && <p className="note">{msg}</p>}{err && <p className="error">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Kuting…' : 'Saqlash'}</button>
    </form>
  );
}

function SiteSettingsEditor() {
  const [s, setS] = useState(blankSettings);
  const [langTab, setLangTab] = useState('uz');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const set = (k, v) => setS((o) => ({ ...o, [k]: v }));

  useEffect(() => {
    supabase.from('hero_settings').select('*').eq('id', 'main').maybeSingle().then(({ data, error }) => {
      if (error) setErr(error.message);
      else if (data) {
        setS({
          ...blankSettings(),
          ...data,
          services_uz: normalizeServices(data.services_uz),
          services_ru: normalizeServices(data.services_ru),
          services_en: normalizeServices(data.services_en),
        });
      }
      setLoading(false);
    });
  }, []);

  async function pickHeroMedia(files) {
    if (!files?.length) return;
    setErr(''); setBusy(true);
    try {
      const file = files[0];
      setMsg(`Yuklanmoqda: ${file.name}`);
      const folder = file.type.startsWith('video/') ? 'hero-videos' : 'hero';
      const url = await upload(file, folder);
      set('media_url', url);
      if (file.type.startsWith('video/')) set('media_type', 'video');
      else set('media_type', 'image');
      setMsg('Fayl yuklandi. “Saqlash” tugmasini bosing.');
    } catch (e) { setErr(e.message || 'Yuklab bo‘lmadi'); setMsg(''); }
    setBusy(false);
  }

  async function pickAboutPhoto(files) {
    if (!files?.length) return;
    setErr(''); setBusy(true);
    try {
      const file = files[0];
      setMsg(`Rasm yuklanmoqda: ${file.name}`);
      const url = await uploadFile(file, 'about', { isImage: true });
      set('about_photo_url', url);
      setMsg('About rasmi yuklandi. “Saqlash” tugmasini bosing.');
    } catch (e) { setErr(e.message || 'Rasmni yuklab bo‘lmadi'); setMsg(''); }
    setBusy(false);
  }

  async function pickCvFile(files) {
    if (!files?.length) return;
    setErr(''); setBusy(true);
    try {
      const file = files[0];
      setMsg(`CV yuklanmoqda: ${file.name}`);
      const url = await uploadFile(file, 'cv', { isImage: false });
      set('cv_url', url);
      setMsg('CV fayli yuklandi. “Saqlash” tugmasini bosing.');
    } catch (e) { setErr(e.message || 'CVni yuklab bo‘lmadi'); setMsg(''); }
    setBusy(false);
  }

  const srvKey = `services_${langTab}`;
  const services = s[srvKey] || [];
  const updateService = (idx, pos, val) => set(srvKey, services.map((row, i) => (i === idx ? (pos === 0 ? [val, row[1]] : [row[0], val]) : row)));
  const addService = () => set(srvKey, [...services, ['', '']]);
  const removeService = (idx) => set(srvKey, services.filter((_, i) => i !== idx));

  async function save(e) {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true);
    const payload = {
      ...blankSettings(),
      ...s,
      id: 'main',
      services_uz: normalizeServices(s.services_uz),
      services_ru: normalizeServices(s.services_ru),
      services_en: normalizeServices(s.services_en),
    };
    const { error } = await supabase.from('hero_settings').upsert(payload, { onConflict: 'id' });
    setBusy(false);
    if (error) setErr(error.message); else setMsg('Sayt sozlamalari saqlandi.');
  }

  if (loading) return <p className="status">Yuklanmoqda…</p>;

  return (
    <form className="editor" onSubmit={save}>
      <div className="row">
        <h2>Sayt sozlamalari (Hero, About Me, Xizmatlar, Aloqa)</h2>
        <div className="langs">
          {['uz', 'ru', 'en'].map((l) => (
            <button type="button" key={l} aria-pressed={langTab === l} onClick={() => setLangTab(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
      </div>

      <div className="fields">
        <div className="wide box">
          <b>Hero fon</b>
          <label>Fon turi
            <select value={s.media_type || 'image'} onChange={(e) => set('media_type', e.target.value)}>
              <option value="image">Rasm</option>
              <option value="video">Video</option>
              <option value="animation">Animatsiya (CSS)</option>
            </select>
          </label>
          <label>Media havolasi (URL)
            <input value={s.media_url || ''} onChange={(e) => set('media_url', e.target.value.trim())} placeholder="https://…" />
          </label>
          <input type="file" accept="image/*,video/*" disabled={busy} onChange={(e) => pickHeroMedia([...e.target.files])} />
          <label>Animatsiya CSS (background)
            <input value={s.animation_css || ''} onChange={(e) => set('animation_css', e.target.value)} placeholder="radial-gradient(...)" />
          </label>
        </div>

        <label className="wide">Hero kichik yozuv ({langTab.toUpperCase()})
          <input value={s[`kicker_${langTab}`] || ''} onChange={(e) => set(`kicker_${langTab}`, e.target.value)} />
        </label>
        <label className="wide">Hero sarlavha ({langTab.toUpperCase()})
          <input value={s[`title_${langTab}`] || ''} onChange={(e) => set(`title_${langTab}`, e.target.value)} />
        </label>
        <label className="wide">Hero tavsif ({langTab.toUpperCase()})
          <textarea rows="3" value={s[`lead_${langTab}`] || ''} onChange={(e) => set(`lead_${langTab}`, e.target.value)} />
        </label>
        <label>Tugma matni ({langTab.toUpperCase()})
          <input value={s[`cta_${langTab}`] || ''} onChange={(e) => set(`cta_${langTab}`, e.target.value)} />
        </label>
        <label>Iqtibos ({langTab.toUpperCase()})
          <input value={s[`quote_${langTab}`] || ''} onChange={(e) => set(`quote_${langTab}`, e.target.value)} />
        </label>

        <div className="wide box">
          <b>About Me (Rasm va CV)</b>
          <label>Sarlavha ({langTab.toUpperCase()})
            <input value={s[`about_title_${langTab}`] || ''} onChange={(e) => set(`about_title_${langTab}`, e.target.value)} placeholder="Men haqimda" />
          </label>
          <label>Matn ({langTab.toUpperCase()})
            <textarea rows="4" value={s[`about_text_${langTab}`] || ''} onChange={(e) => set(`about_text_${langTab}`, e.target.value)} />
          </label>
          <label>CV tugmasi matni ({langTab.toUpperCase()})
            <input value={s[`cv_label_${langTab}`] || ''} onChange={(e) => set(`cv_label_${langTab}`, e.target.value)} placeholder="CV yuklab olish" />
          </label>

          <label>About rasm URL
            <input value={s.about_photo_url || ''} onChange={(e) => set('about_photo_url', e.target.value.trim())} placeholder="https://…" />
          </label>
          {safeUrl(s.about_photo_url) && <div className="thumb"><Media url={s.about_photo_url} /></div>}
          <input type="file" accept="image/*" disabled={busy} onChange={(e) => pickAboutPhoto([...e.target.files])} />
          {s.about_photo_url && (
            <button type="button" className="btn ghost sm" onClick={() => set('about_photo_url', '')}>Rasmni olib tashlash</button>
          )}

          <label>CV fayl URL (PDF)
            <input value={s.cv_url || ''} onChange={(e) => set('cv_url', e.target.value.trim())} placeholder="/cv.pdf yoki https://…" />
          </label>
          <input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(e) => pickCvFile([...e.target.files])} />
          {s.cv_url && (
            <div className="row">
              <a href={s.cv_url} target="_blank" rel="noreferrer">Joriy CVni ochish</a>
              <button type="button" className="btn ghost sm" onClick={() => set('cv_url', '')}>CVni olib tashlash</button>
            </div>
          )}
        </div>

        <div className="wide box">
          <div className="row"><b>Xizmatlar ({langTab.toUpperCase()})</b><button type="button" className="btn ghost sm" onClick={addService}><Plus size={14} /> Xizmat qo‘shish</button></div>
          {services.map(([title, text], i) => (
            <div className="row" key={i}>
              <input value={title} onChange={(e) => updateService(i, 0, e.target.value)} placeholder="Xizmat nomi" />
              <input value={text} onChange={(e) => updateService(i, 1, e.target.value)} placeholder="Qisqa izoh" />
              <button type="button" className="icon-btn" onClick={() => removeService(i)} aria-label="O‘chirish"><Trash2 size={15} /></button>
            </div>
          ))}
        </div>

        <label className="wide">Aloqa sarlavha ({langTab.toUpperCase()})
          <input value={s[`contact_title_${langTab}`] || ''} onChange={(e) => set(`contact_title_${langTab}`, e.target.value)} />
        </label>
        <label className="wide">Aloqa matni ({langTab.toUpperCase()})
          <textarea rows="2" value={s[`contact_text_${langTab}`] || ''} onChange={(e) => set(`contact_text_${langTab}`, e.target.value)} />
        </label>

        <label>Email<input value={s.contact_email || ''} onChange={(e) => set('contact_email', e.target.value.trim())} placeholder="hello@example.com" /></label>
        <label>Telefon<input value={s.contact_phone || ''} onChange={(e) => set('contact_phone', e.target.value)} placeholder="+998 90 000 00 00" /></label>
        <label>Telegram<input value={s.contact_telegram || ''} onChange={(e) => set('contact_telegram', e.target.value.trim())} placeholder="https://t.me/…" /></label>
        <label>Instagram<input value={s.contact_instagram || ''} onChange={(e) => set('contact_instagram', e.target.value.trim())} placeholder="https://instagram.com/…" /></label>
      </div>

      {msg && <p className="note">{msg}</p>}{err && <p className="error">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Kuting…' : 'Saqlash'}</button>
    </form>
  );
}

export default function AdminPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState('projects');
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [login, setLogin] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    document.title = 'Admin';
    if (!supabase) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) setErr(error.message); else setProjects(data || []);
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(false); return; }
    supabase.rpc('is_portfolio_admin').then(({ data }) => { setIsAdmin(data === true); if (data === true) load(); });
  }, [session, load]);

  async function signIn(e) {
    e.preventDefault(); setErr('');
    const { error } = await supabase.auth.signInWithPassword(login);
    if (error) setErr('Email yoki parol noto‘g‘ri.');
  }
  async function remove(id) {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    setConfirmId(null);
    if (error) setErr(error.message); else { setNote('Loyiha o‘chirildi.'); load(); }
  }
  async function toggle(p) {
    const { error } = await supabase.from('projects').update({ published: !p.published }).eq('id', p.id);
    if (error) setErr(error.message); else load();
  }

  async function moveProject(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= projects.length || reordering) return;

    setErr('');
    setNote('');
    setReordering(true);

    const next = [...projects];
    [next[index], next[target]] = [next[target], next[index]];
    const updated = next.map((item, idx) => ({ ...item, sort_order: idx + 1 }));
    setProjects(updated);

    const results = await Promise.all(
      updated.map((item) =>
        supabase.from('projects').update({ sort_order: item.sort_order }).eq('id', item.id)
      )
    );

    setReordering(false);
    const failed = results.find((r) => r.error);
    if (failed) {
      setErr(failed.error.message);
      load();
    } else {
      setNote('Loyihalar tartibi saqlandi.');
    }
  }

  if (!ready) return <p className="status">…</p>;
  if (!isSupabaseConfigured) return <div className="login"><h1>Sozlash kerak</h1><p>Supabase ulanmagan. README.md dagi 3-bosqichni bajaring, so‘ng .env faylini to‘ldiring.</p><a className="btn" href="/">Saytga qaytish</a></div>;
  if (!session) return (
    <form className="login" onSubmit={signIn}>
      <h1>Admin kirish</h1>
      <label>Email<input type="email" required autoComplete="username" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} /></label>
      <label>Parol<input type="password" required autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></label>
      {err && <p className="error">{err}</p>}
      <button className="btn">Kirish</button>
    </form>
  );
  if (!isAdmin) return <div className="login"><h1>Ruxsat yo‘q</h1><p>Bu hisob admin ro‘yxatida yo‘q. README.md dagi 6–7-qadamni tekshiring.</p><button className="btn" onClick={() => supabase.auth.signOut()}>Chiqish</button></div>;

  return (
    <div className="admin">
      <header className="admin-bar">
        <a href="/" className="back"><ArrowLeft size={16} /> Saytga qaytish</a>
        <div className="row">
          <button className={tab === 'projects' ? 'chip on' : 'chip'} onClick={() => { setTab('projects'); setEditing(null); }}>Loyihalar</button>
          <button className={tab === 'settings' ? 'chip on' : 'chip'} onClick={() => { setTab('settings'); setEditing(null); }}>Sayt sozlamalari</button>
          <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}><LogOut size={14} /> Chiqish</button>
        </div>
      </header>
      <main className="admin-main">
        {tab === 'settings' ? <SiteSettingsEditor /> : editing ? <Editor initial={editing} onDone={(m) => { setEditing(null); if (m) setNote(m); load(); }} /> : (
          <>
            <div className="row"><h1>Loyihalar ({projects.length})</h1><button className="btn" onClick={() => { setNote(''); setEditing(blank()); }}><Plus size={16} /> Yangi loyiha</button></div>
            {note && <p className="note">{note}</p>}{err && <p className="error">{err}</p>}
            <ul className="plist">
              {projects.map((p, i) => (
                <li key={p.id}>
                  <div className="p-thumb">{safeUrl(p.cover_url) ? <Media url={p.cover_url} /> : <Placeholder />}</div>
                  <div className="p-info"><b>{i + 1}. {p.title}</b><small>{p.category === 'Interior' ? 'Interyer' : 'Eksteryer'} · {p.year || '—'}</small></div>
                  <button type="button" className="icon-btn" disabled={i === 0 || reordering} onClick={() => moveProject(i, -1)} aria-label="Yuqoriga"><ArrowUp size={16} /></button>
                  <button type="button" className="icon-btn" disabled={i === projects.length - 1 || reordering} onClick={() => moveProject(i, 1)} aria-label="Pastga"><ArrowDown size={16} /></button>
                  <button className={p.published ? 'chip on' : 'chip'} onClick={() => toggle(p)}>{p.published ? 'Nashr etilgan' : 'Qoralama'}</button>
                  <button className="icon-btn" onClick={() => { setNote(''); setEditing({ ...blank(), ...p, gallery_urls: p.gallery_urls || [] }); }} aria-label="Tahrirlash"><Pencil size={16} /></button>
                  {confirmId === p.id
                    ? <button className="btn danger sm" onClick={() => remove(p.id)}>Ha, o‘chirish</button>
                    : <button className="icon-btn" onClick={() => setConfirmId(p.id)} aria-label="O‘chirish"><Trash2 size={16} /></button>}
                </li>
              ))}
            </ul>
            {!projects.length && <p className="status">Hali loyiha yo‘q. “Yangi loyiha” tugmasini bosing.</p>}
          </>
        )}
      </main>
    </div>
  );
}