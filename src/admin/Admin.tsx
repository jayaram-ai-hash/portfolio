import {useCallback, useEffect, useState, FormEvent} from 'react';
import type {Session} from '@supabase/supabase-js';
import {db, Item, recovering} from '../lib/supabase';
import {fields} from './fields';
import Editor from './Editor';
type Msg = {id: string; name: string; email: string; subject: string; budget: string; details: string; created_at: string};

export default function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [reset, setReset] = useState(recovering);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState('overview');
  const [items, setItems] = useState<Item[]>([]);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [edit, setEdit] = useState<(Partial<Item> & {kind: string}) | null>(null);
  const [note, setNote] = useState(''); const [q, setQ] = useState('');

  useEffect(() => {
    db.auth.getSession().then(({data}) => setSession(data.session));
    const {data} = db.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setReset(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([db.from('items').select('*').order('position'), db.from('messages').select('*').order('created_at', {ascending: false})]);
    setItems(a.data || []); setMessages(b.data || []);
    if (a.error || b.error) setNote((a.error || b.error)!.message);
  }, []);
  const uid = session?.user.id;
  useEffect(() => {
    setAdmin(null); if (!uid) return;
    db.rpc('is_admin').then(({data}) => { setAdmin(Boolean(data)); if (data) load(); });
  }, [uid, load]);

  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || ''), password = String(f.get('password') || '');
    if (reset) {
      const {error} = await db.auth.updateUser({password});
      setNote(error ? error.message : 'Password updated'); if (!error) setReset(false); return;
    }
    const forgot = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'forgot';
    const {error} = forgot ? await db.auth.resetPasswordForEmail(email, {redirectTo: location.origin + '/admin'})
      : await db.auth.signInWithPassword({email, password});
    setNote(error ? error.message : forgot ? 'Check your email for the reset link.' : '');
  }
  if (!session || reset) return <main className="center"><form onSubmit={auth}>
    <h1>{reset ? 'New password' : 'Admin'}</h1>
    {!reset && <label>Email<input name="email" type="email" required/></label>}
    <label>Password<input name="password" type="password" minLength={8}/></label>
    <button className="btn">{reset ? 'Update password' : 'Sign in'}</button>
    {!reset && <button className="chip" value="forgot">Forgot password</button>}
    <p role="status">{note}</p></form></main>;
  if (!admin) return <main className="center"><p>{admin === null ? 'Checking access…' : 'This account is not an admin.'}</p><button className="chip" onClick={() => db.auth.signOut()}>Sign out</button></main>;

  async function run(p: PromiseLike<{error: {message: string} | null}>, ok: string) {
    const {error} = await p; setNote(error ? error.message : ok); load();
  }
  const list = items.filter(i => i.kind === tab);
  async function move(i: number, step: number) {
    const next = [...list]; [next[i], next[i + step]] = [next[i + step], next[i]];
    const res = await Promise.all(next.map((r, n) => db.from('items').update({position: n}).eq('id', r.id)));
    setNote(res.find(r => r.error)?.error?.message || 'Reordered'); load();
  }
  async function removeImages() {
    const {data, error} = await db.storage.from('media').list('', {limit: 1000});
    if (error) return setNote(error.message);
    const used = JSON.stringify(items.map(i => i.data));
    const unused = (data || []).map(f => f.name).filter(n => !used.includes(n));
    if (!unused.length) return setNote('No unused images.');
    if (confirm(`Delete ${unused.length} unused images?`)) run(db.storage.from('media').remove(unused), 'Images deleted');
  }
  const stats = [['Projects', items.filter(i => i.kind === 'projects').length], ['Published projects', items.filter(i => i.kind === 'projects' && i.published).length],
    ['Skills', items.filter(i => i.kind === 'skills').length], ['Messages', messages.length], ['Published items', items.filter(i => i.published).length], ['Hidden drafts', items.filter(i => !i.published).length]];
  const single = ['hero', 'about', 'contact', 'seo'].includes(tab);

  return <div className="admin">
    <aside>{['overview', ...Object.keys(fields), 'messages'].map(t => <button key={t} className="chip" aria-pressed={tab === t} onClick={() => { setTab(t); setEdit(null); setQ(''); }}>{t}</button>)}
      <button className="chip" onClick={() => db.auth.signOut()}>Log out</button></aside>
    <main><h2>{tab}</h2><p role="status">{note}</p>
      {tab === 'overview' && <><div className="grid">{stats.map(([l, n]) => <article key={l}><h3>{n}</h3>{l}</article>)}</div>
        <h3>Recent inquiries</h3>{messages.slice(0, 3).map(m => <p key={m.id}>{m.name}: {m.subject}</p>)}{!messages.length && <p>None yet.</p>}
        <button className="chip" onClick={removeImages}>Delete unused images</button></>}
      {(tab === 'messages' || fields[tab]) && !edit && <input placeholder="Search" aria-label="Search" value={q} onChange={e => setQ(e.target.value)}/>}
      {tab === 'messages' && messages.filter(m => JSON.stringify(m).toLowerCase().includes(q.toLowerCase())).map(m => <article key={m.id}>
        <h3>{m.subject}</h3><a href={'mailto:' + m.email}>{m.name} ({m.email})</a><small>{new Date(m.created_at).toLocaleString()} {m.budget}</small><p className="pre">{m.details}</p>
        <button className="chip" onClick={() => confirm('Delete message?') && run(db.from('messages').delete().eq('id', m.id), 'Deleted')}>Delete</button></article>)}
      {fields[tab] && (edit ? <Editor item={edit} done={m => { setEdit(null); setNote(m); load(); }}/> : <>
        {!(single && list.length) && <button className="btn" onClick={() => setEdit({kind: tab, position: list.length})}>Add</button>}
        {!list.length && <p>Nothing here yet.</p>}
        {list.map((r, i) => (r.data.title || r.data.name || r.data.email || tab).toLowerCase().includes(q.toLowerCase()) && <article key={r.id}>
          <h3>{r.data.title || r.data.name || r.data.email || tab}</h3><small>{r.published ? 'Published' : 'Hidden'}</small>
          <div className="row"><button className="chip" onClick={() => setEdit(r)}>Edit</button>
            <button className="chip" onClick={() => run(db.from('items').update({published: !r.published}).eq('id', r.id), 'Updated')}>{r.published ? 'Hide' : 'Publish'}</button>
            <button className="chip" disabled={!i} onClick={() => move(i, -1)}>↑</button>
            <button className="chip" disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button className="chip" onClick={() => confirm('Delete permanently?') && run(db.from('items').delete().eq('id', r.id), 'Deleted')}>Delete</button></div></article>)}
      </>)}
    </main></div>;
}
