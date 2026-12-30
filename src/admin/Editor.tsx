import {useState} from 'react';
import {db, Item} from '../lib/supabase';
import {fields, long} from './fields';

export default function Editor({item, done}: {item: Partial<Item> & {kind: string}; done: (msg: string) => void}) {
  const [data, setData] = useState<Record<string, string>>(item.data || {});
  const [published, setPublished] = useState(item.published || false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function upload(key: string, file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3145728) return setError('Use JPG, PNG or WebP under 3 MB.');
    setBusy(true);
    const path = `${crypto.randomUUID()}.${file.type.split('/')[1]}`;
    const {error} = await db.storage.from('media').upload(path, file);
    setBusy(false); if (error) return setError(error.message);
    const url = db.storage.from('media').getPublicUrl(path).data.publicUrl;
    setData(d => ({...d, [key]: key === 'screenshots' && d[key] ? d[key] + '\n' + url : url}));
  }
  async function save() {
    setBusy(true);
    const row = {kind: item.kind, data, published, position: item.position || 0};
    const {error} = item.id ? await db.from('items').update(row).eq('id', item.id) : await db.from('items').insert(row);
    setBusy(false); if (error) setError(error.message); else done('Saved');
  }
  return <div className="panel">
    {fields[item.kind].map(k => <div key={k}><label>{k}
      {long.includes(k) ? <textarea rows={4} value={data[k] || ''} onChange={e => setData({...data, [k]: e.target.value})}/>
        : <input value={data[k] || ''} placeholder={k === 'featured' ? 'yes' : ''} onChange={e => setData({...data, [k]: e.target.value})}/>}</label>
      {(k === 'image' || k === 'screenshots') && <><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={'Upload ' + k} onChange={e => upload(k, e.target.files?.[0])}/>
        <div className="row">{(data[k] || '').split('\n').filter(Boolean).map(u => <img key={u} className="thumb" src={u} alt="Preview"/>)}</div></>}
    </div>)}
    <label className="row"><input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)}/>Published</label>
    <p role="alert">{error}</p>
    <div className="row"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Working…' : 'Save'}</button><button className="chip" onClick={() => done('')}>Cancel</button></div>
  </div>;
}
