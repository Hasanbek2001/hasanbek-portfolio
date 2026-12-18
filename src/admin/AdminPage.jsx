import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Media, Placeholder } from '../components/Media';
import { prepareImage, safeUrl } from '../lib/media';

const MAX = 50 * 1024 * 1024;
const blank = () => ({ title: '', category: 'Interior', type: '', location: '', year: String(new Date().getFullYear()), description: '', cover_url: '', gallery_urls: [], video_url: '', animation_url: '', published: false });

async function upload(file, folder) {
  const f = await prepareImage(file);
  if (f.size > MAX) throw new Error(`"${file.name}" juda katta (eng ko‘pi bilan 50 MB).`);
  const ext = (f.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('project-media').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) throw error;
  return supabase.storage.from('project-media').getPublicUrl(path).data.publicUrl;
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

export default function AdminPage() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [login, setLogin] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    document.title = 'Admin';
    if (!supabase) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('projects').select('*').order('created_at', { ascending: false });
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
        <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}><LogOut size={14} /> Chiqish</button>
      </header>
      <main className="admin-main">
        {editing ? <Editor initial={editing} onDone={(m) => { setEditing(null); if (m) setNote(m); load(); }} /> : (
          <>
            <div className="row"><h1>Loyihalar ({projects.length})</h1><button className="btn" onClick={() => { setNote(''); setEditing(blank()); }}><Plus size={16} /> Yangi loyiha</button></div>
            {note && <p className="note">{note}</p>}{err && <p className="error">{err}</p>}
            <ul className="plist">
              {projects.map((p) => (
                <li key={p.id}>
                  <div className="p-thumb">{safeUrl(p.cover_url) ? <Media url={p.cover_url} /> : <Placeholder />}</div>
                  <div className="p-info"><b>{p.title}</b><small>{p.category === 'Interior' ? 'Interyer' : 'Eksteryer'} · {p.year || '—'}</small></div>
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
