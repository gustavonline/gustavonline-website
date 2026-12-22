import { useState, useEffect, useRef } from "react";
import { ArrowIcon } from "../family/ArrowIcon";
import { submitNewsletter } from "../family/newsletter";
import reviewed from "./index.json";
import { archive as loadArchive, design } from "./letter-covers";
import "./letters.css";

const editions = reviewed.map((e) => ({ ...e, local: true, ...design(e) }));

export const home = "/";
export const archive = "/newsletter/";
const thanks = archive + "thank-you/";
const urlFor = (edition) =>
  edition.local ? "/notes/" + edition.slug + "/" : edition.url;
const first = editions.at(-1);
const firstLetter = urlFor(first);
const dateLabel = (
  date,
  format = { day: "numeric", month: "long", year: "numeric" },
) => new Date(date).toLocaleDateString("en-GB", { ...format, timeZone: "UTC" });
const slug = (path) => path.replace(/\/$/, "");
const current =
  new URLSearchParams(location.search).get("spa") === "/newsletter"
    ? "/newsletter"
    : slug(location.pathname);
const issue = editions.find((edition) => current === slug(urlFor(edition)));
export const isLetter = !!issue;
export const isArchive = current === slug(archive) || current === slug(thanks);
export const newTab = { target: "_blank", rel: "noopener noreferrer" };

export function Signup({ onArchive = false }) {
  const [state, set] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (state === "busy") return;
    const form = event.currentTarget;
    set("busy");
    try {
      await submitNewsletter(form.elements.email.value, "gustavonline");
      form.reset();
      set("done");
      if (onArchive) {
        window.history.replaceState(
          window.history.state,
          "",
          "/newsletter#bookshelf",
        );
        form.scrollIntoView({ block: "center" });
      }
    } catch {
      set("error");
    }
  }
  return (
    <section className="signup" aria-label="Newsletter signup">
      {!onArchive && (
        <p>
          Every Monday I share real notes from running my business, working with
          clients and life away from my desk.
        </p>
      )}
      <form onSubmit={submit} aria-busy={state === "busy"}>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="Your email address"
          aria-label="Your email address"
        />
        <button disabled={state === "busy"}>
          {state === "busy" ? "Subscribing…" : "Subscribe"}
        </button>
      </form>
      <div className="signup-meta" role="status">
        {state === "done" ? (
          <span className="signup-links">
            You are on the list.{" "}
            {!onArchive && (
              <a href={archive} {...newTab}>
                Browse the archive
              </a>
            )}
          </span>
        ) : state === "error" ? (
          <span className="signup-links">
            Signup could not be completed. Please try again.
          </span>
        ) : (
          <>
            <span className="signup-links">
              {onArchive ? (
                <span>Occasionally I send an extra note.</span>
              ) : (
                <>
                  <a href={firstLetter} {...newTab}>
                    First letter ·{" "}
                    <time dateTime={first.date}>
                      {dateLabel(first.date, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </a>
                  <a href={archive} {...newTab}>
                    Archive
                  </a>
                </>
              )}
            </span>
            <span className="signup-note">
              Personally written by Gustav and Loom. Unsubscribe anytime.
            </span>
          </>
        )}
      </div>
    </section>
  );
}

// An unfamiliar topic still gets a unique, repeatable pixel landscape.
function Landscape({ seed }) {
  const sunX = 16 + (seed % 64);
  const night = seed % 2 === 0;
  const accent = night ? "#f5e1a7" : "#ffc481";
  const ridge = (shift, base) =>
    Array.from({ length: 24 }, (_, i) => {
      const y =
        base +
        Math.round(7 * Math.sin((i + shift) / 3)) +
        ((seed >>> i % 26) & 3);
      return <rect key={i} x={i * 4} y={y} width="4" height={68 - y} />;
    });
  return (
    <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
      {night &&
        Array.from({ length: 10 }, (_, i) => (
          <rect
            key={i}
            x={4 + i * 9}
            y={2 + ((seed >>> (2 * i)) % 22)}
            width="2"
            height="2"
            fill="#fff9e9"
          />
        ))}
      <circle
        cx={sunX}
        cy={14 + ((seed >>> 9) % 12)}
        r={night ? 7 : 11}
        fill={accent}
      />
      <g fill="#f3dcc0">{ridge(seed % 20, 32)}</g>
      <g fill="#fff" opacity=".42">
        {ridge((seed >>> 12) % 18, 39)}
      </g>
      <g fill="#211d25" opacity=".8">
        {ridge((seed >>> 18) % 21, 52)}
        {seed % 3 === 0 &&
          Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={i * 13}
              y={33 + ((seed >>> (3 * i)) % 17)}
              width="9"
              height="31"
            />
          ))}
      </g>
    </svg>
  );
}

function Cover({ edition, index, total }) {
  const { cover, date, hue, saturation, seed, coverTitle } = edition;
  const longest = Math.max(...coverTitle.split(/\s+/).map((s) => s.length));
  const size = Math.min(24, 166 / longest, 340 / coverTitle.length);
  return (
    <span
      className={"cover " + cover}
      aria-hidden="true"
      style={{
        "--hue": hue,
        "--saturation": saturation + "%",
        "--detail": "hsl(" + (((seed >>> 7) % 60) + 16) + " 80% 73%)",
        "--title-size": size + "cqw",
      }}
    >
      <span className="imprint">
        No. {String(total - index).padStart(2, "0")}
      </span>
      <strong>{edition.coverTitle}</strong>
      {cover === "audio" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path
            d="M17 43V23h6v-8h9V9h32v6h9v8h6v20"
            fill="none"
            stroke="#f3e6c6"
            strokeWidth="6"
          />
          <path fill="#292533" d="M10 36h18v23H10zM68 36h18v23H68z" />
          <path
            fill="var(--detail)"
            d="M23 31h9v32h-9zM64 31h9v32h-9zM39 41h4v11h-4zM46 35h4v23h-4zM53 41h4v11h-4z"
          />
        </svg>
      ) : cover === "plant" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path
            stroke="#e1df97"
            strokeWidth="4"
            d="M48 44V16m0 20L30 21m18 6L68 11"
          />
          <path
            fill="#b8d28f"
            d="M14 13h18v5h5v11H20v-6h-6zM55 8h9V4h15v11h-6v5H55z"
          />
          <path fill="#a24e31" d="M31 42h34v15h-5v7H36v-7h-5z" />
          <path fill="var(--detail)" d="M26 37h44v10H26z" />
        </svg>
      ) : cover === "bread" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path
            fill="#4a281b"
            d="M9 35h6V24h9v-7h10v-5h28v5h10v7h9v11h6v17h-9v5H18v-5H9z"
          />
          <path
            fill="#db9149"
            d="M14 35h6V25h7v-5h10v-5h22v5h10v5h7v10h6v10H14z"
          />
          <path
            fill="var(--detail)"
            d="M32 21h7v7h-4v7h-7v-8h4zM48 15h7v9h-5v7h-7v-9h5zM62 21h7v7h-4v7h-7v-8h4z"
          />
        </svg>
      ) : cover === "landscape" ? (
        <Landscape seed={seed} />
      ) : cover === "notebook" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path fill="#352925" d="M7 11h81v48H7z" />
          <path fill="#f3d9b2" d="M9 8h76v48H9z" />
          <path fill="#ffefce" d="M10 6h37v48H10zM50 6h34v48H50z" />
          <path
            stroke="#b89971"
            strokeWidth="2"
            d="M15 15h24m-24 7h27m-27 7h18m-18 7h21m-21 7h13"
          />
          <path
            stroke="#ad592e"
            strokeWidth="4"
            d="M54 19h23M54 29h23M54 39h23"
          />
          <path fill="var(--detail)" d="M45 6h4v56l-2-2-2 2z" />
        </svg>
      ) : cover === "camera" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path fill="#191f22" d="M13 18h70v40H13zM31 10h32v10H31z" />
          <path fill="#d2c8a9" d="M12 16h71v10H12zM34 9h26v10H34z" />
          <circle cx="48" cy="36" r="19" fill="#acaba1" />
          <circle cx="48" cy="36" r="16" fill="#263039" />
          <circle cx="48" cy="36" r="10" fill="#476475" />
          <path fill="#fcebd4" d="M42 29h6v5h-6z" />
          <path fill="var(--detail)" d="M71 30h6v5h-6z" />
        </svg>
      ) : cover === "council" ? (
        <svg viewBox="0 0 96 68" shapeRendering="crispEdges">
          <path fill="#f1dfb8" d="M6 6h56v29H27v7h-5v-4h-5v-3H6z" />
          <path stroke="#674739" strokeWidth="4" d="M14 16h39M14 24h24" />
          <path fill="#313a32" d="M39 28h51v28H79v7h-5v-4h-5v-3H39z" />
          <path
            stroke="var(--detail)"
            strokeWidth="5"
            strokeDasharray="5 6"
            d="M51 42h30"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 96 68" fill="none" shapeRendering="crispEdges">
          <path fill="#343a2f" d="M7 64h82v2H7zM14 4h71v47H14z" />
          <path
            fill="#e1dec9"
            d="M12 2h71v49H12zM42 51h11v9H42zM33 60h29v3H33z"
          />
          <path
            fill="#aaa995"
            d="M42 51h11v4H42zM33 63h29v1H33zM83 3h2v47h-2z"
          />
          <path fill="#272b26" d="M15 5h65v41H15zM47 48h2v1h-2z" />
          <path
            fill="#ffead0"
            d="M23 15h1v5h-1zm-2 2h5v1h-5zM68 28h1v5h-1zm-2 2h5v1h-5zM32 10h1v1h-1zM57 39h2v1h-2zM21 36h1v1h-1zM71 10h1v1h-1zM60 14h2v1h-2z"
          />
          <path
            fill="var(--detail)"
            d="M44 13h8v2h4v3h2v3h2v8h-2v4h-3v2h-4v2h-8v-2h-4v-3h-2v-3h-2v-8h2v-3h3v-3h4z"
          />
          <path
            fill="#c85620"
            d="M56 18h2v3h2v8h-2v4h-3v2h-4v2h-8v-2h-4v-3h8v-2h4v-3h3v-4h2z"
          />
          <path
            stroke="#fdf1ce"
            strokeWidth="1.5"
            d="M58 16Q83 5 54 24T37 28"
          />
        </svg>
      )}
      <span className="imprint">
        {dateLabel(date, { month: "short", year: "numeric" })}
      </span>
    </span>
  );
}

function Archive() {
  const [editions, update] = useState(() =>
    reviewed.map((e) => ({ ...e, local: true, ...design(e) })),
  );
  useEffect(() => {
    let live = true;
    loadArchive(reviewed).then((letters) => {
      if (live) update(letters);
    });
    return () => {
      live = false;
    };
  }, []);
  const [list, setList] = useState(false);
  const track = useRef(null);
  const [range, setRange] = useState({ first: 0, last: 0 });
  useEffect(() => {
    if (list) return;
    const row = track.current;
    function measure() {
      const width = row.firstElementChild?.getBoundingClientRect().width;
      if (!width) return;
      const first = Math.max(0, Math.round(row.scrollLeft / width));
      const last = Math.min(
        editions.length,
        first + Math.round(row.clientWidth / width),
      );
      setRange((prev) =>
        prev.first === first && prev.last === last ? prev : { first, last },
      );
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    row.addEventListener("scroll", measure);
    measure();
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [list, editions.length]);
  function move(direction) {
    const row = track.current;
    row.scrollBy({
      left: direction * row.firstElementChild.getBoundingClientRect().width,
    });
  }
  return (
    <section id="bookshelf" aria-labelledby="archive-title">
      <header className="archive-bar">
        <h2 id="archive-title">Archive</h2>
        <div role="group" aria-label="Archive view">
          <button aria-pressed={!list} onClick={() => setList(false)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2 2h3v12H2zM7 2v12m2-11 3-1 3 11-3 1z" />
            </svg>
            Shelf
          </button>
          <button aria-pressed={list} onClick={() => setList(true)}>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M1 3h2m2 0h10M1 8h2m2 0h10M1 13h2m2 0h10" />
            </svg>
            List
          </button>
        </div>
      </header>
      <div
        ref={track}
        className={list ? "letter-list" : "shelf-row"}
        id="archive-entries"
      >
        {editions.map((edition, index) => (
          <a
            key={edition.slug}
            className={"edition " + (list ? "compact" : "shelf")}
            href={urlFor(edition)}
            {...newTab}
          >
            <Cover total={editions.length} edition={edition} index={index} />
            <span className="blurb">
              <time dateTime={edition.date}>{dateLabel(edition.date)}</time>
              <strong>{edition.title}</strong>
            </span>
          </a>
        ))}
      </div>
      {!list &&
        range.last > 0 &&
        range.last - range.first < editions.length && (
          <div className="shelf-pager" role="group" aria-label="Browse letters">
            <button
              aria-controls="archive-entries"
              aria-label="Newer letters"
              disabled={range.first === 0}
              onClick={() => move(-1)}
            >
              <ArrowIcon direction="left" />
            </button>
            <span aria-live="polite">
              {range.first + 1}–{range.last} of {editions.length}
            </span>
            <button
              aria-controls="archive-entries"
              aria-label="Older letters"
              disabled={range.last === editions.length}
              onClick={() => move(1)}
            >
              <ArrowIcon direction="right" />
            </button>
          </div>
        )}
    </section>
  );
}

export function Bookshelf() {
  const confirmation = current === slug(thanks);
  useEffect(() => {
    if (confirmation)
      window.history.replaceState(
        window.history.state,
        "",
        "/newsletter#bookshelf",
      );
    if (location.hash === "#bookshelf")
      document.getElementById("bookshelf")?.scrollIntoView();
  }, [confirmation]);
  return (
    <main className="letters">
      <h1>My Monday letters</h1>
      <p className="introduction">
        Every Monday I write about the week I’ve just had. What I’m making, what
        went wrong and what we got up to at home.
      </p>
      <Signup onArchive />
      <Archive />
    </main>
  );
}

function LinkedText({ text, links = [] }) {
  const parts = [];
  for (const [label, href] of links) {
    const at = text.indexOf(label);
    if (at < 0) continue;
    parts.push(
      text.slice(0, at),
      <a key={parts.length} href={href} {...newTab}>
        {label}
      </a>,
    );
    text = text.slice(at + label.length);
  }
  return (
    <>
      {parts}
      {text}
    </>
  );
}

function Body({ blocks }) {
  const elements = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.type === "image") {
      elements.push(
        <figure key={i}>
          <img
            src={"/assets/notes/" + block.file}
            alt={block.caption}
            loading={i > 2 ? "lazy" : "eager"}
          />
          <figcaption>{block.caption}</figcaption>
        </figure>,
      );
    } else if (block.type === "li") {
      const items = [];
      do {
        items.push(
          <li key={i}>
            <LinkedText {...blocks[i]} />
          </li>,
        );
        i++;
      } while (blocks[i]?.type === "li");
      elements.push(<ul key={i - 1}>{items}</ul>);
      i--;
    } else {
      const Tag = block.type === "h2" || block.type === "h3" ? block.type : "p";
      elements.push(
        <Tag key={i}>
          <LinkedText {...block} />
        </Tag>,
      );
    }
  }
  return elements;
}

export function Issue() {
  const next = editions[editions.indexOf(issue) + 1];
  return (
    <main className="letters issue">
      <a className="back" href={archive + "#bookshelf"}>
        <ArrowIcon direction="left" /> All letters
      </a>
      <article>
        <header>
          <time dateTime={issue.date}>{dateLabel(issue.date)}</time>
          <h1>{issue.title}</h1>
        </header>
        {window.letterBody ? (
          <Body blocks={window.letterBody} />
        ) : (
          <p>{issue.excerpt}</p>
        )}
      </article>
      {next && (
        <a className="older" href={urlFor(next)}>
          Previous letter · {next.title}
        </a>
      )}
      <a className="back" href={archive}>
        <ArrowIcon direction="left" /> More about the newsletter
      </a>
    </main>
  );
}
