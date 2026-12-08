import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { contact, PLAYER_TONE, PLAYER_TONES, projects, type Project } from './data/projects';
import Pattern from './Pattern';
import { education, experience, personalPhotos, records, skills, type CrateRecord, type RecordId } from './data/records';

/* ---------- text ---------- */

/** Renders `**bold**` spans in note strings as <strong>. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 ? <strong key={i}>{part}</strong> : part,
      )}
    </>
  );
}

/* ---------- routing ---------- */

type Route = { record: RecordId | null; projectId: string | null };

const CRATE: Route = { record: null, projectId: null };
const PULL_MS = 680;

function parseHash(hash: string): Route | undefined {
  // '#/' -> crate, '#/projects/bookr' -> that project, '#/experience' -> that record.
  // Old project links ('#/bookr') still work. Plain anchors ('#top') are ignored.
  if (hash === '' || hash === '#' || hash === '#/') return CRATE;
  if (!hash.startsWith('#/')) return undefined;
  let path: string;
  try {
    path = decodeURIComponent(hash.slice(2));
  } catch {
    return CRATE; // malformed escape, e.g. '#/%'
  }
  const [first, second] = path.split('/');
  if (records.some((r) => r.id === first)) {
    const projectId =
      first === 'projects' && projects.some((p) => p.id === second) ? second : null;
    return { record: first as RecordId, projectId };
  }
  if (projects.some((p) => p.id === first)) return { record: 'projects', projectId: first };
  return CRATE;
}

function toHash(r: Route) {
  if (!r.record) return '#/';
  return r.projectId ? `#/${r.record}/${r.projectId}` : `#/${r.record}`;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const tone = PLAYER_TONES[PLAYER_TONE];

/* ---------- discs ---------- */

/** Every disc on the player is the same marker-labelled burned CD for now. */
const CD_ART = '/assets/discs/cd-rish.webp';

function Vinyl({ record }: { record: CrateRecord }) {
  return (
    <span className="vinyl" style={{ '--label': record.label } as React.CSSProperties}>
      <span className="vinyl-label" />
    </span>
  );
}

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <polygon points="7,4 20,12 7,20" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="8" y1="5" x2="8" y2="19" />
      <line x1="16" y1="5" x2="16" y2="19" />
    </svg>
  );
}

function EjectIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12,5 20,14 4,14" />
      <line x1="4" y1="19" x2="20" y2="19" />
    </svg>
  );
}

function PrevIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <line x1="6" y1="5" x2="6" y2="19" />
      <polygon points="18,5 9,12 18,19" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <polygon points="6,5 15,12 6,19" />
      <line x1="18" y1="5" x2="18" y2="19" />
    </svg>
  );
}

/* ---------- background ---------- */

function Background({ project }: { project?: Project }) {
  return (
    <div className="bg" aria-hidden="true">
      {project && (
        <div key={project.id} className="bg-wash fade-in">
          <img src={project.img} alt="" />
        </div>
      )}
      <Pattern />
    </div>
  );
}

/* ---------- the crate (landing) ---------- */

function Sleeve({
  record,
  depth,
  state,
  disabled,
  onHover,
  onPull,
}: {
  record: CrateRecord;
  depth: number;
  state: 'idle' | 'lifted' | 'leaning' | 'pulled';
  disabled: boolean;
  onHover: (depth: number | null) => void;
  onPull: () => void;
}) {
  return (
    <button
      type="button"
      className={`sleeve sleeve--${record.id} is-${state}`}
      style={{ '--d': depth, zIndex: state === 'pulled' ? 40 : 10 - depth } as React.CSSProperties}
      onPointerEnter={() => onHover(depth)}
      onPointerLeave={() => onHover(null)}
      onFocus={() => onHover(depth)}
      onBlur={() => onHover(null)}
      onClick={onPull}
      disabled={disabled}
      aria-label={`Pull ${record.title} from the crate`}
    >
      <span className="sleeve-disc" aria-hidden="true">
        <Vinyl record={record} />
      </span>
      <span className="sleeve-cover" aria-hidden="true">
        <span className="sleeve-art" />
        <span className="sleeve-title">{record.title}</span>
      </span>
    </button>
  );
}

function Crate({ onPull }: { onPull: (id: RecordId) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const [pulling, setPulling] = useState<RecordId | null>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pull = (id: RecordId) => {
    if (pulling) return;
    if (prefersReducedMotion()) {
      onPull(id);
      return;
    }
    setPulling(id);
    timer.current = window.setTimeout(() => onPull(id), PULL_MS);
  };

  return (
    <div className={pulling ? 'crate is-pulling' : 'crate'}>
      <img className="crate-back" src="/assets/crate-back.webp" alt="" width={840} height={566} />
      <div className="crate-stack">
        {records.map((r, depth) => {
          let state: 'idle' | 'lifted' | 'leaning' | 'pulled' = 'idle';
          if (pulling) state = pulling === r.id ? 'pulled' : 'idle';
          else if (hover !== null && depth === hover) state = 'lifted';
          else if (hover !== null && depth < hover) state = 'leaning';
          return (
            <Sleeve
              key={r.id}
              record={r}
              depth={depth}
              state={state}
              disabled={pulling !== null}
              onHover={setHover}
              onPull={() => pull(r.id)}
            />
          );
        })}
      </div>
      <div className="crate-front" aria-hidden="true">
        <img src="/assets/crate-front.webp" alt="" width={840} height={498} />
        <span className="crate-stamp">Rishabh Sabnavis &nbsp;/&nbsp; records</span>
      </div>
    </div>
  );
}

function Landing({ onPull }: { onPull: (id: RecordId) => void }) {
  const quickLinks = [
    contact.resume && { href: contact.resume, label: 'RESUME', external: true },
    contact.github && { href: contact.github, label: 'GITHUB', external: true },
    contact.linkedin && { href: contact.linkedin, label: 'LINKEDIN', external: true },
    contact.email && { href: `mailto:${contact.email}`, label: 'EMAIL', external: false },
  ].filter(Boolean) as { href: string; label: string; external: boolean }[];

  return (
    <main className="landing">
      <div className="intro">
        <h1 id="landing-title" className="intro-name" tabIndex={-1}>Rishabh Sabnavis</h1>
        <p className="intro-line">
          Software and AI engineer. CS at UT Dallas, seeking May 2027 new grad roles.{' '}
          <strong>Pick a record.</strong>
        </p>
      </div>
      <Crate onPull={onPull} />
      {quickLinks.length > 0 && (
        <nav className="landing-links" aria-label="Quick links">
          {quickLinks.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target={l.external ? '_blank' : undefined}
              rel={l.external ? 'noreferrer' : undefined}
            >
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </main>
  );
}

/* ---------- player ---------- */

function Player({
  discKey,
  disc,
  readout,
  playing,
  onToggle,
  onEject,
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
}: {
  discKey: string;
  disc: ReactNode;
  readout: string;
  playing: boolean;
  onToggle: () => void;
  onEject: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  prevLabel?: string;
  nextLabel?: string;
}) {
  const hasTrackNav = Boolean(onPrev && onNext);
  return (
    <div className="player">
      <div className="glass player-card">
        <div className="player-crop">
          <img
            className="player-art"
            src="/assets/cd-player.webp"
            alt="Minimal bone-white CD player with an orange button"
            fetchPriority="high"
            style={{ filter: tone.filter }}
          />
          <div className="disc-slot">
            <div key={discKey} className="disc-in">
              <div
                className={playing ? 'spinner spinner--cd' : 'spinner spinner--cd paused'}
                style={{ '--ring': tone.ring } as React.CSSProperties}
              >
                {disc}
                <div className="sheen" aria-hidden="true" />
                <div className="clamp" aria-hidden="true" />
                <div className="spindle" aria-hidden="true" />
              </div>
            </div>
          </div>
          <div className="led on" aria-hidden="true" />
        </div>
      </div>

      <div className={hasTrackNav ? 'readout readout--deck' : 'readout'}>
        <div className="lcd">
          <span className="lcd-main">{readout}</span>
          <span className="lcd-status">{playing ? 'PLAY' : 'PAUSE'}</span>
        </div>
        {hasTrackNav && (
          <button
            type="button"
            className="ctrl"
            onClick={onPrev}
            aria-label={prevLabel ?? 'Previous project'}
          >
            <PrevIcon />
          </button>
        )}
        <button
          type="button"
          className="ctrl ctrl--play"
          onClick={onToggle}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        {hasTrackNav && (
          <button
            type="button"
            className="ctrl"
            onClick={onNext}
            aria-label={nextLabel ?? 'Next project'}
          >
            <NextIcon />
          </button>
        )}
        <button type="button" className="ctrl" onClick={onEject} aria-label="Eject and go back to the crate">
          <EjectIcon />
        </button>
      </div>

    </div>
  );
}

/* ---------- liner notes per record ---------- */

function ProjectNotes({ project, onBack }: { project: Project; onBack: () => void }) {
  return (
    <article key={project.id} className="notes-article fade-in" aria-labelledby="track-title">
      <button type="button" className="text-btn" onClick={onBack}>
        All projects
      </button>
      <span className="label">
        TRACK {project.num} / {project.kind}
      </span>
      <h2 id="track-title" className="track-title" tabIndex={-1}>
        {project.title}
      </h2>
      {project.status && (
        <p className="status">
          <span className="status-dot" aria-hidden="true" />
          {project.status}
        </p>
      )}
      <p className="blurb">{project.blurb}</p>
      <ul className="note-list">
        {project.notes.map((n) => (
          <li key={n}>
            <span className="plus" aria-hidden="true">+</span>
            <span><Rich text={n} /></span>
          </li>
        ))}
      </ul>
      <ul className="chips" aria-label="Stack">
        {project.stack.map((s) => (
          <li key={s} className="chip">{s}</li>
        ))}
      </ul>
      {project.links && (
        <div className="track-links">
          {project.links.github && (
            <a href={project.links.github} target="_blank" rel="noreferrer">
              GITHUB <span className="visually-hidden">for {project.title}</span>
            </a>
          )}
          {project.links.demo && (
            <a href={project.links.demo} target="_blank" rel="noreferrer">
              DEMO <span className="visually-hidden">of {project.title}</span>
            </a>
          )}
          {project.links.devpost && (
            <a href={project.links.devpost} target="_blank" rel="noreferrer">
              DEVPOST <span className="visually-hidden">page for {project.title}</span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}

function Tracklist({ onPick }: { onPick: (id: string) => void }) {
  return (
    <article className="notes-article fade-in" aria-labelledby="track-title">
      <h2 id="track-title" className="track-title" tabIndex={-1}>Projects</h2>
      <p className="blurb">
        Voice agents, speech middleware, context compression and an iOS app. Pick a track
        to put its disc on.
      </p>
      <ol className="tracklist">
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" className="track-row" onClick={() => onPick(p.id)}>
              <span className="track-num">{p.num}</span>
              <span className="track-name">{p.title}</span>
              <span className="track-kind">{p.kind.toLowerCase()}</span>
            </button>
          </li>
        ))}
      </ol>
    </article>
  );
}

function ExperienceNotes() {
  return (
    <article className="notes-article fade-in" aria-labelledby="track-title">
      <div className="notes-head">
        <h2 id="track-title" className="track-title" tabIndex={-1}>Experience</h2>
        {contact.resume && (
          <a className="text-btn" href={contact.resume} target="_blank" rel="noreferrer">
            Resume (PDF)
          </a>
        )}
      </div>
      <div className="roles">
        {experience.map((r) => (
          <section key={r.org} className="role">
            <h3 className="role-org">{r.org}</h3>
            <p className="role-meta">
              {r.role}, {r.dates}
            </p>
            <ul className="note-list">
              {r.notes.map((n) => (
                <li key={n}>
                  <span className="plus" aria-hidden="true">+</span>
                  <span><Rich text={n} /></span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="edu-block" aria-labelledby="edu-label">
        <h3 id="edu-label" className="label">Education</h3>
        <div className="role">
          <h4 className="role-org">{education.school}</h4>
          <p className="role-meta">
            {education.degree} &middot; {education.location} &middot; {education.graduation}
          </p>
          <ul className="note-list">
            <li>
              <span className="plus" aria-hidden="true">+</span>
              <span>
                <strong>Relevant Coursework:</strong> {education.coursework.join(', ')}
              </span>
            </li>
            <li>
              <span className="plus" aria-hidden="true">+</span>
              <span>
                <strong>Activities &amp; Societies:</strong> {education.activities.join(', ')}
              </span>
            </li>
          </ul>
        </div>
      </section>
      <div className="skills-block">
        <span className="label">Skills</span>
        <ul className="chips" aria-label="Skills">
          {skills.map((s) => (
            <li key={s} className="chip">{s}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function PersonalNotes() {
  return (
    <article className="notes-article fade-in" aria-labelledby="track-title">
      <h2 id="track-title" className="track-title" tabIndex={-1}>Personal</h2>
      <p className="blurb">
        I&apos;m a senior in Computer Science at UT Dallas, specializing in AI/ML and graduating
        May 2027.
      </p>
      <ul className="note-list">
        <li>
          <span className="plus" aria-hidden="true">+</span>
          <span>Music: I produce as RISH</span>
        </li>
        <li>
          <span className="plus" aria-hidden="true">+</span>
          <span>Dance: Captain of the UTD Raftaar Bollywood Fusion Collegiate Dance team</span>
        </li>
        <li>
          <span className="plus" aria-hidden="true">+</span>
          <span>
            Currently reading: <em>The Picture of Dorian Gray</em>
          </span>
        </li>
        <li>
          <span className="plus" aria-hidden="true">+</span>
          <span>
            Latest in my personal knowledge base: audio agents and AI tools for music producers
          </span>
        </li>
      </ul>
      <div className="booklet">
        {personalPhotos.map((ph) => (
          <figure key={ph.src} className="booklet-photo">
            <img src={ph.src} alt={ph.alt} width={ph.width} height={ph.height} loading="lazy" decoding="async" />
            <figcaption>{ph.caption}</figcaption>
          </figure>
        ))}
      </div>
    </article>
  );
}

function ContactNotes() {
  return (
    <article className="notes-article fade-in" aria-labelledby="track-title">
      <h2 id="track-title" className="track-title" tabIndex={-1}>Contact</h2>
      <img
        className="portrait"
        src="/assets/portrait.webp"
        alt="Rishabh Sabnavis in a dark suit and blue tie, smiling"
        width={800}
        height={1000}
        decoding="async"
      />
      <p className="blurb">
        I&apos;m looking for new grad software and AI engineering roles. Email is the fastest way
        to reach me.
      </p>
      <ul className="contact-list">
        {contact.email && (
          <li>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </li>
        )}
        {contact.resume && (
          <li>
            <a href={contact.resume} target="_blank" rel="noreferrer">Resume (PDF)</a>
          </li>
        )}
        {contact.linkedin && (
          <li>
            <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </li>
        )}
        {contact.github && (
          <li>
            <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>
          </li>
        )}
      </ul>
    </article>
  );
}

/* ---------- project rack ---------- */

function Rack({ loadedId, onPick }: { loadedId: string | null; onPick: (id: string) => void }) {
  return (
    <section className="glass panel rack" aria-labelledby="rack-label">
      <div className="rack-head">
        <h2 id="rack-label" className="label">THE RACK</h2>
        <span className="label label-count">
          {String(projects.length).padStart(2, '0')} DISCS
        </span>
      </div>
      <div className="rack-grid">
        {projects.map((p) => {
          const loaded = p.id === loadedId;
          return (
            <button
              key={p.id}
              type="button"
              className="rack-btn"
              onClick={() => onPick(p.id)}
              aria-label={`Load ${p.title} into the player`}
              aria-pressed={loaded}
            >
              {loaded ? (
                <span className="rack-playing">
                  <span>PLAYING</span>
                </span>
              ) : (
                <span className="rack-disc">
                  <span className="rack-sheen" />
                  <span className="rack-hole" />
                </span>
              )}
              <span className="rack-caption">
                <span className="rack-num">{p.num}</span>
                <span className="rack-title">{p.title}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- record view ---------- */

function RecordView({
  route,
  go,
}: {
  route: Route & { record: RecordId };
  go: (r: Route, opts?: { keepFocus?: boolean }) => void;
}) {
  const [playing, setPlaying] = useState(true);
  const workRef = useRef<HTMLElement>(null);
  const scrollPending = useRef(false);
  const record = records.find((r) => r.id === route.record)!;
  const projectIndex = projects.findIndex((p) => p.id === route.projectId);
  const project = projectIndex >= 0 ? projects[projectIndex] : undefined;

  const pickProject = (id: string) => {
    scrollPending.current = true;
    go({ record: 'projects', projectId: id === route.projectId ? null : id });
    setPlaying(true);
  };

  const prevProject =
    projectIndex >= 0
      ? projects[(projectIndex - 1 + projects.length) % projects.length]
      : projects[projects.length - 1];
  const nextProject =
    projectIndex >= 0
      ? projects[(projectIndex + 1) % projects.length]
      : projects[0];

  const stepProject = (targetId: string) => {
    go({ record: 'projects', projectId: targetId }, { keepFocus: true });
    setPlaying(true);
  };

  // Jump only once the new notes are in the page, and not smoothly: Safari can drop
  // a smooth scroll when the page height changes.
  useEffect(() => {
    if (!scrollPending.current) return;
    scrollPending.current = false;
    const el = workRef.current;
    if (el && el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }, [route.projectId]);

  let notes: ReactNode;
  if (record.id === 'projects') {
    notes = project ? (
      <ProjectNotes project={project} onBack={() => go({ record: 'projects', projectId: null })} />
    ) : (
      <Tracklist onPick={pickProject} />
    );
  } else if (record.id === 'experience') notes = <ExperienceNotes />;
  else if (record.id === 'personal') notes = <PersonalNotes />;
  else notes = <ContactNotes />;

  return (
    <>
      <div className="record-bar">
        <button type="button" className="text-btn back-btn" onClick={() => go(CRATE)}>
          Back to the crate
        </button>
      </div>
      <section id="work" ref={workRef} className="work" aria-label={record.title}>
        <Player
          discKey={project ? project.id : record.id}
          disc={
            <img className="disc-img" src={CD_ART} alt="" width={800} height={800} decoding="async" />
          }
          readout={
            project
              ? `${project.num}  ${project.title.toUpperCase()}`
              : `${record.title.toUpperCase()}`
          }
          playing={playing}
          onToggle={() => setPlaying((p) => !p)}
          onEject={() => go(CRATE)}
          onPrev={record.id === 'projects' ? () => stepProject(prevProject.id) : undefined}
          onNext={record.id === 'projects' ? () => stepProject(nextProject.id) : undefined}
          prevLabel={record.id === 'projects' ? `Previous project: ${prevProject.title}` : undefined}
          nextLabel={record.id === 'projects' ? `Next project: ${nextProject.title}` : undefined}
        />
        <div className="glass panel notes">{notes}</div>
      </section>
      {record.id === 'projects' && <Rack loadedId={route.projectId} onPick={pickProject} />}
    </>
  );
}

/* ---------- footer ---------- */

function Footer() {
  const links = [
    contact.resume && { href: contact.resume, label: 'RESUME' },
    contact.github && { href: contact.github, label: 'GITHUB' },
    contact.linkedin && { href: contact.linkedin, label: 'LINKEDIN' },
    contact.soundcloud && { href: contact.soundcloud, label: 'SOUNDCLOUD' },
  ].filter(Boolean) as { href: string; label: string }[];
  return (
    <footer className="glass footer">
      {contact.email ? (
        <a href={`mailto:${contact.email}`}>{contact.email.toUpperCase()}</a>
      ) : (
        <span className="footer-label">CONTACT</span>
      )}
      <div className="footer-links">
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
            {l.label}
          </a>
        ))}
      </div>
    </footer>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash) ?? CRATE);
  const [announce, setAnnounce] = useState('');

  const routeRef = useRef(route);
  routeRef.current = route;
  const focusPending = useRef(false);

  const go = useCallback((next: Route, opts?: { keepFocus?: boolean }) => {
    if (routeRef.current.record !== next.record) window.scrollTo({ top: 0, behavior: 'instant' });
    focusPending.current = !opts?.keepFocus;
    setRoute(next);
    const rec = records.find((r) => r.id === next.record);
    const proj = projects.find((p) => p.id === next.projectId);
    setAnnounce(proj ? `Now playing: ${proj.title}` : rec ? `Now playing: ${rec.title}` : 'Back at the crate');
    if (toHash(next) !== (window.location.hash || '#/')) {
      window.history.pushState(null, '', toHash(next));
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const r = parseHash(window.location.hash);
      if (r) setRoute(r);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // The button that was pressed is usually gone after a move, so hand focus to the new heading.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    document
      .getElementById(route.record ? 'track-title' : 'landing-title')
      ?.focus({ preventScroll: true });
  }, [route]);

  const project = projects.find((p) => p.id === route.projectId);

  return (
    <div className="page">
      <Background project={project} />
      {route.record ? (
        <div className="wrap">
          <header className="glass nav">
            <a
              href="#/"
              className="logo"
              onClick={(e) => {
                e.preventDefault();
                go(CRATE);
              }}
            >
              Rishabh Sabnavis
            </a>
            <nav aria-label="Primary" className="nav-links">
              {records.map((r) => (
                <a
                  key={r.id}
                  href={`#/${r.id}`}
                  aria-current={route.record === r.id ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    go({ record: r.id, projectId: null });
                  }}
                >
                  {r.title.toUpperCase()}
                </a>
              ))}
              {contact.resume && (
                <a href={contact.resume} target="_blank" rel="noreferrer">
                  RESUME
                </a>
              )}
            </nav>
          </header>

          <main>
            <RecordView key={route.record} route={route as Route & { record: RecordId }} go={go} />
          </main>

          <Footer />
        </div>
      ) : (
        <Landing onPull={(id) => go({ record: id, projectId: null })} />
      )}
      <div className="visually-hidden" aria-live="polite">
        {announce}
      </div>
    </div>
  );
}
