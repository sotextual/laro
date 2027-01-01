/** The mark, header and photo that every Shelomi project shares. */
export function Mark() {
  return <svg className="f-m" viewBox="0 0 48 48" aria-hidden="true"><path d="M-400 24H448"/><circle className="f-g f-mk" cx="24" cy="24" r="17"/><path className="f-f" d="M24 15.5l8.1 5.9-3.1 9.5h-10l-3.1-9.5z"/></svg>;
}

export function FamilyHeader({ links }: { links: { label: string; href: string; wide?: boolean }[] }) {
  return (
    <header className="f-head">
      <a className="f-me" href="#start"><Mark />Laro FC</a>
      <nav aria-label="Main">{links.map((l) => <a key={l.href} href={l.href} className={l.wide ? 'f-x' : undefined}>{l.label}</a>)}</nav>
    </header>
  );
}

export function FamilyPhoto({ src, alt }: { src: string; alt: string }) {
  return <div className="f-stage"><img src={src} alt={alt} width={2400} height={840} /></div>;
}
