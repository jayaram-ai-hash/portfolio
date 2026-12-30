import {useEffect, useState} from 'react';
import {motion, useScroll} from 'motion/react';
import {db, configured, Item, safeUrl, lines} from '../lib/supabase';
import Section from '../components/Section';
import Contact from '../components/Contact';

export default function Home() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState('');
  const [light, setLight] = useState(false);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Item | null>(null);
  const {scrollYProgress} = useScroll();

  useEffect(() => {
    if (!configured) { setItems([]); setError('Supabase is not configured. See README.md.'); return; }
    db.from('items').select('*').eq('published', true).order('position').then(({data, error}) => {
      setItems(data || []); if (error) setError('Content could not be loaded.');
      const seo = data?.find(i => i.kind === 'seo')?.data;
      if (seo?.title) document.title = seo.title;
      if (seo?.text) document.querySelector('meta[name=description]')?.setAttribute('content', seo.text);
    });
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = light ? 'light' : 'dark'; }, [light]);
  if (!items) return <main className="center"><p className="pulse">JK</p></main>;

  const of = (k: string) => items.filter(i => i.kind === k);
  const hero = of('hero')[0]?.data || {name: 'Jayaram Kabirath', headline: 'Independent Freelancer & Digital Creator'};
  const link = (u: string | undefined, label: string) => safeUrl(u) && <a href={u} target="_blank" rel="noreferrer">{label}</a>;

  const cards = (kind: string, title: string) => {
    const all = of(kind); if (!all.length) return null;
    const cats = [...new Set(all.map(i => i.data.category).filter(Boolean))];
    const shown = all.filter(i => !filter[kind] || i.data.category === filter[kind]);
    if (kind === 'projects') shown.sort((a, b) => Number(b.data.featured === 'yes') - Number(a.data.featured === 'yes'));
    return <Section id={kind} title={title}>
      {cats.length > 1 && <div className="row">{['', ...cats].map(c =>
        <button key={c} className="chip" aria-pressed={(filter[kind] || '') === c} onClick={() => setFilter({...filter, [kind]: c})}>{c || 'All'}</button>)}</div>}
      <div className={'grid ' + kind}>{shown.map(({id, data: d, ...rest}) => <article key={id}>
        {safeUrl(d.image) && <img src={d.image} alt={d.alt || d.title} loading="lazy"/>}
        {d.featured === 'yes' && <span className="chip">Featured</span>}
        <small>{[d.category, d.organization, d.date].filter(Boolean).join(' · ')}</small>
        <h3>{d.title}</h3><p>{d.text}</p>
        {d.features && <ul>{lines(d.features).map(f => <li key={f}>{f}</li>)}</ul>}
        {d.level && <p>Level: {d.level}</p>}
        {d.price && <strong>From {d.price}</strong>}{d.delivery && <small>Delivery: {d.delivery}</small>}
        <div className="row">
          {kind === 'projects' && <button className="chip" onClick={() => setOpen({id, data: d, ...rest})}>Details</button>}
          {link(d.demo, 'Live demo')}{link(d.source, 'Source code')}{link(d.url, 'View link')}
          {(kind === 'services' || kind === 'pricing') && <a href="#contact">Enquire</a>}
        </div>
      </article>)}</div>
    </Section>;
  };
  const about = of('about')[0]?.data, contact = of('contact')[0]?.data;

  return <>
    <motion.div className="progress" style={{scaleX: scrollYProgress}}/>
    <nav><a href="#top" className="logo">JK</a>
      <button className="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>Menu</button>
      <div className={menu ? 'links open' : 'links'} onClick={() => setMenu(false)}>
        {['about', 'skills', 'projects', 'services', 'contact'].filter(k => k === 'contact' || of(k).length).map(k => <a key={k} href={'#' + k}>{k}</a>)}
        <button className="chip" onClick={() => setLight(!light)}>{light ? 'Dark' : 'Light'}</button>
      </div></nav>
    <main id="top">
      {error && <p role="alert">{error}</p>}
      <header className="hero">
        {hero.availability && <p className="badge">{hero.availability}</p>}
        <h1>{hero.name.split(' ').map((w, i) => <motion.span key={i} initial={{opacity: 0, y: 60}} animate={{opacity: 1, y: 0}} transition={{delay: i * .15, duration: .9}}>{w} </motion.span>)}</h1>
        <h2>{hero.headline}</h2><p>{hero.text}</p>
        <div className="row"><a className="btn" href={of('projects').length ? '#projects' : '#contact'}>Explore My Work</a><a className="btn ghost" href="#contact">Let’s Work Together</a></div>
        <div className="row">{of('social').map(s => <span key={s.id}>{link(s.data.url, s.data.title)}</span>)}</div>
      </header>
      {about && <Section id="about" title={about.title || 'About'}><div className="split">
        {safeUrl(about.image) && <img src={about.image} alt={about.alt || hero.name} loading="lazy"/>}
        <div><p className="pre">{about.text}</p><small>{about.location}</small>
          <ul>{lines(about.features).map(f => <li key={f}>{f}</li>)}</ul></div></div></Section>}
      {cards('skills', 'Skills')}{cards('projects', 'Selected work')}{cards('services', 'Services')}{cards('pricing', 'Packages')}{cards('timeline', 'Experience & achievements')}
      <Section id="contact" title="Have a project in mind? Let’s create something exceptional.">
        <div className="split"><div><p>Need a custom quote? Share the details.</p>
          {contact?.email && <a href={'mailto:' + contact.email}>{contact.email}</a>}<p>{contact?.location}</p></div><Contact/></div>
      </Section>
    </main>
    <footer>© {new Date().getFullYear()} {hero.name} · <a href="#top">Back to top ↑</a></footer>
    {open && <dialog ref={el => { if (el && !el.open) el.showModal(); }} onClose={() => setOpen(null)}>
      <button className="chip" onClick={() => setOpen(null)}>Close</button>
      <h3>{open.data.title}</h3><p className="pre">{open.data.details || open.data.text}</p><small>{open.data.tech}</small>
      {lines(open.data.screenshots).filter(safeUrl).map((s, i) => <img key={s} src={s} alt={`${open.data.title} screenshot ${i + 1}`} loading="lazy"/>)}
    </dialog>}
  </>;
}
