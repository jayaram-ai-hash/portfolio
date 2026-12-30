import {createClient} from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const configured = Boolean(url && key);
export const db = createClient(url || 'http://localhost:54321', key || 'missing');
export let recovering = location.hash.includes('type=recovery');
db.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') recovering = true; });
export type Item = {id: string; kind: string; data: Record<string, string>; position: number; published: boolean};
export const safeUrl = (u?: string) => u && /^(https?:\/\/|mailto:)/i.test(u) ? u : undefined;
export const lines = (s?: string) => (s || '').split('\n').map(x => x.trim()).filter(Boolean);
