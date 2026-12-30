import {useState, FormEvent} from 'react';
import {db} from '../lib/supabase';
export default function Contact() {
  const [state, set] = useState(''); const [busy, setBusy] = useState(false);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true); set('');
    const {error} = await db.rpc('submit_message', {p_name: f.name, p_email: f.email, p_subject: f.subject, p_budget: f.budget, p_details: f.details, p_trap: f.website});
    setBusy(false); set(error ? error.message : 'Thank you. Your message has been sent.');
    if (!error) form.reset();
  }
  return <form onSubmit={send}>
    <label>Name<input name="name" required minLength={2} maxLength={100}/></label>
    <label>Email<input name="email" type="email" required maxLength={200}/></label>
    <label>Subject<input name="subject" required minLength={2} maxLength={150}/></label>
    <label>Budget (optional)<input name="budget" maxLength={100}/></label>
    <label>Project details<textarea name="details" required minLength={10} maxLength={4000} rows={5}/></label>
    <input name="website" className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true"/>
    <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
    <p role="status">{state}</p>
  </form>;
}
