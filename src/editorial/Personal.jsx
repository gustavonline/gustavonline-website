import { useMedia } from "./media";
import { useState, useRef } from "react";
import { PixelField } from "../features/landing/components/PixelField";
import { SocialLinks } from "../features/landing/components/SocialLinks";
import { BrandIcon } from "../features/landing/components/BrandIcon";
import { Architecture } from "./Architecture";
import {
  Signup,
  Bookshelf,
  Issue,
  archive,
  home,
  isLetter,
  isArchive,
  newTab,
} from "./letters";
import { FamilyMark } from "../family/FamilyMark";
import contributions from "./activity.json";
import { ArrowIcon } from "../family/ArrowIcon";
import { WalkInCounter } from "../portal/WalkInCounter";
import { siteData } from "../site-data";
import { CopyEmail } from "./copy-email";
import { MoonIcon, SunIcon } from "../portal/BakeryIcons";
import { useTheme } from "../features/landing/hooks/useTheme";
import "../family/typography.css";
import "../family/family.css";
import "./gustavonline.css";

const projects = [
  [
    "Apps",
    "OpenPaperDesign",
    "A canvas for drawing with an AI agent.",
    "gustavonline/openpaperdesign",
    "openpaperdesign",
  ],
  [
    "Apps",
    "Pi Desktop",
    "A desktop home for the Pi coding agent.",
    "gustavonline/pi-desktop",
    "pi-desktop",
  ],
  [
    "Apps",
    "OpenRecorder",
    "Record your screen and camera, then keep the clips locally.",
    "gustavonline/openrecorder",
    "recorder",
  ],
  [
    "Apps",
    "Elvis Presley Café",
    "A little jukebox for company while I work.",
    "https://gustavonline.github.io/elvispresley.cafe/",
    "jukebox",
  ],
  [
    "Tools",
    "Codex Model Bridge",
    "Use Claude Code from inside Codex.",
    "gustavonline/codex-model-bridge",
    "codex-bridge",
  ],
  [
    "Tools",
    "Omarchy AI Model Dock",
    "Run language models on your own Linux machine.",
    "gustavonline/omarchy-ai-model-dock",
  ],
  [
    "Tools",
    "Local Pi worker",
    "Hand a coding task to a local model.",
    "gustavonline/local-ai-pi-worker",
  ],
  [
    "Systems",
    "The Onlinesourdough Method",
    "Data and context routines for AI agents, plus a hosted MCP server.",
    "onlinesourdough/OSM-plugin",
    "osm",
  ],
  [
    "Systems",
    "Agentic System",
    "Set up tools, access and review for AI agents.",
    "arcitai/agentic-system",
    "agentic-systems",
  ],
  [
    "Systems",
    "Agentic Power BI",
    "Take a question from raw data to a checked report.",
    "arcitai/Agentic-PowerBI-System",
  ],
];
const history = [
  [
    "2026",
    "Finishing my bachelor’s degree",
    "I am wrapping up my degree in IT architecture. My bachelor project focuses on agentic systems for software development: the software development lifecycle, guardrails, permissions and keeping humans in control.",
  ],
  [
    "2023–25",
    "Second-time dad & Arc’IT AI consultancy",
    <>
      After taking on consulting projects at{" "}
      <a {...newTab} href="https://arcitai.com/">
        Arc’IT AI
      </a>
      , I started realizing I would need to hire people and keep chasing bigger
      projects, right at the same time I became a dad for the second time. It
      was hard to see how a traditional consultancy could stay sustainable
      around family life. As technology moved fast, I also noticed my clients
      could do more and more themselves. That sparked the idea of structuring
      data and context properly so business owners can stay in control, which
      became the start of onlinesourdough.
    </>,
  ],
  [
    "2023",
    "Inside a large IT team",
    "At MAKEEN Energy I worked with business data across the group. I could follow a number all the way back to its source and still need to ask someone what it meant.",
  ],
  [
    "2022",
    "Going independent",
    "I started gustavonline because I wanted to see how far I could take the things I had learned running our shop. I took on web projects, played around with market data and started studying IT architecture. I was already sketching out Arc’IT AI. Back then I wanted to build a big IT consultancy.",
  ],
  [
    "2021–24",
    "First-time dad & Organic Universe",
    <>
      I became a first-time dad at a young age, at 21, and at the same time
      started my first business. While still working in IT, Victor and I
      launched{" "}
      <a {...newTab} href="https://www.instagram.com/officialorganicuniverse/">
        Organic Universe
      </a>{" "}
      with the idea of making everyday products more responsibly, starting with
      a phone case in five colours. We designed the brand together, and I took
      care of the technical side: building our Shopify store in Liquid,
      connecting shipping and stock apps, and finding our first buyers through
      paid ads on Instagram and Facebook. We also made a deal with MAKEEN Energy
      so customers could send their old cases back for recycling.
    </>,
  ],
  [
    "2020–22",
    "From customer support to IT at Deco Group",
    "Back in 2020 I started in customer support at Deco Group. I kept asking questions about clumsy processes until a great boss gave me a chance to move into the IT team. Working on webshops and internal business systems was where I first saw how a company actually runs on software.",
  ],
  [
    "2013",
    "First gaming PC and starting YouTube",
    "Built my first gaming PC and started making Minecraft and gaming videos on YouTube. Discovering that you could become a YouTube Partner quickly became my big goal as a kid.",
  ],
  [
    "2012",
    "Livestreaming Minecraft on Twitch",
    "Started livestreaming Minecraft on Twitch from my bedroom. No audience to speak of, plenty of enthusiasm.",
  ],
  [
    "2011",
    "Unofficial IT department",
    "I wanted my friends to join my Minecraft server. Apparently that involved learning how a router, IP addresses and port forwarding work.",
  ],
];
function Media() {
  const media = useMedia();
  const isSunday =
    typeof window !== "undefined" && new Date().getDay() === 0;
  return (
    <section className="media">
      <h2>Media</h2>
      <div>
        {media.map(({ id, label, title, action, link, language }) => (
          <a key={id} href={link} {...newTab}>
            <span className={id}>
              <BrandIcon name={id} />
              {label}
            </span>
            <b lang={language}>{title}</b>
            <small>
              {action} <ArrowIcon />
            </small>
          </a>
        ))}
      </div>
    </section>
  );
}

function BusinessArchitecture() {
  const isSunday =
    typeof window !== "undefined" && new Date().getDay() === 0;
  return (
    <section className="stack">
      <h2>My Business Operating Model</h2>
      <p>
        Grounded in one shared sourdough starter of data and context. When I
        change how I work, every piece of software and AI agent works from the
        same truth.
      </p>
      <Architecture />
      <a
        className="more"
        href="https://starters.onlinesourdough.com/architecture/"
        {...newTab}
      >
        Explore my full setup <ArrowIcon />
      </a>
    </section>
  );
}

function Projects() {
  const [filter, pick] = useState("Apps");
  const isSunday =
    typeof window !== "undefined" && new Date().getDay() === 0;
  return (
    <>
      <div
        className="filters"
        role="group"
        aria-label="Filter open-source projects"
      >
        {["Apps", "Tools", "Systems"].map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => pick(k)}>
            {k}
          </button>
        ))}
      </div>
      <ul className="projects">
        {projects
          .filter(([type]) => type === filter)
          .map(([type, title, desc, path, icon]) => (
            <li key={path}>
              <a
                {...newTab}
                href={
                  path.startsWith("https://")
                    ? path
                    : "https://github.com/" + path
                }
              >
                {icon === "jukebox" ? (
                  <img
                    className="jukebox"
                    src="/assets/elvis-cafe-vegas-jukebox.jpg"
                    alt=""
                    loading="lazy"
                  />
                ) : icon === "recorder" ? (
                  <span className="recorder" aria-hidden="true" />
                ) : icon === "osm" ? (
                  <img
                    src="/assets/onlinesourdough-mark-large-pixel-v3.svg"
                    alt=""
                    width="28"
                    height="28"
                  />
                ) : icon ? (
                  <img
                    src={"/assets/project-marks/" + icon + ".svg"}
                    alt=""
                    width="28"
                    height="28"
                  />
                ) : (
                  <span className="terminal" aria-hidden="true">
                    ›_
                  </span>
                )}
                <span>
                  <b>{title}</b>
                  {(icon === "recorder" ||
                    icon === "openpaperdesign" ||
                    icon === "agentic-systems" ||
                    icon === "osm") && (
                    <sup>
                      {icon === "recorder"
                        ? "Native"
                        : icon === "openpaperdesign"
                          ? "Canvas"
                          : icon === "osm"
                            ? "MCP"
                            : "Framework"}
                    </sup>
                  )}
                  <small>{desc}</small>
                </span>
                <i aria-hidden="true">
                  <ArrowIcon />
                </i>
              </a>
            </li>
          ))}
      </ul>
    </>
  );
}
const fieldNotes = {
  arcitai: {
    label: "Arc’IT AI",
    text: "My old AI consultancy, before I realized owning context beats chasing projects.",
    align: "left",
  },
  gustav: {
    label: "gustavonline",
    text: "My personal brand, open-source builds and Monday letters from Denmark.",
    align: "center",
  },
  onlinesourdough: {
    label: "onlinesourdough",
    text: "What comes next: helping businesses own their data, context and AI.",
    align: "right",
  },
};

function Landing({ theme }) {
  const activity = useRef(null);
  const [day, read] = useState(null);
  const [activeFieldBrand, setActiveFieldBrand] = useState(null);
  const [fieldHovered, setFieldHovered] = useState(false);
  function inspect(e) {
    const canvas = activity.current.querySelector("canvas");
    if (!canvas.dayGrid) return;
    const { cols, step, originX, originY, gap } = canvas.dayGrid;
    const bounds = canvas.getBoundingClientRect();
    const col = Math.floor(
      (e.clientX - bounds.left - originX + gap / 2) / step,
    );
    const row = Math.floor((e.clientY - bounds.top - originY + gap / 2) / step);
    read(
      col >= 0 && col < cols
        ? contributions.weeks
            .at(col - cols)
            ?.days.find((d) => d.weekday === row)
        : null,
    );
  }
  const [cue, show] = useState(null);
  const hint = (brand) => ({
    onFocus: () => show(brand),
    onBlur: () => show(null),
    onMouseEnter: () => show(brand),
    onMouseLeave: () => show(null),
  });
  const isSunday =
    typeof window !== "undefined" && new Date().getDay() === 0;
  return (
    <main>
      <div
        className="activity"
        ref={activity}
        onPointerEnter={() => setFieldHovered(true)}
        onPointerMove={inspect}
        onPointerDown={inspect}
        onPointerLeave={(e) => {
          setFieldHovered(false);
          if (e.pointerType !== "touch") read(null);
        }}
      >
        <PixelField
          placement="top"
          motion="reveal"
          theme={theme}
          contributions={contributions}
          highlight={cue}
          onZoneChange={setActiveFieldBrand}
        />
        {fieldHovered && activeFieldBrand && fieldNotes[activeFieldBrand] && (
          <div
            className={`activity-brand-tip is-${fieldNotes[activeFieldBrand].align}`}
            role="status"
          >
            <strong>{fieldNotes[activeFieldBrand].label}</strong>
            <span>{fieldNotes[activeFieldBrand].text}</span>
          </div>
        )}
        <div className="key">
          {day && (
            <span>
              {day.date} · {day.count}{" "}
              {day.count === 1 ? "contribution" : "contributions"}
            </span>
          )}
        </div>
      </div>
      <section className="profile" {...hint("gustav")}>
        <img
          className="portrait"
          src="/assets/gustav-natural-192.webp"
          srcSet="/assets/gustav-natural-480.webp 2x"
          width="104"
          height="104"
          alt="Gustav Anderson"
        />
        <div>
          <h1>Gustav Anderson</h1>
          <p className="bio">
            Online sourdough dad from Denmark. I help businesses own their data
            and context so technology and AI work for them, not the other way
            around.
          </p>
          <div className="profile-links-row">
            <SocialLinks />
            <a
              className="jukebox-pill"
              href="https://gustavonline.github.io/elvispresley.cafe/"
              {...newTab}
            >
              <span className="jukebox-notes" aria-hidden="true">
                <span className="note note-a">♪</span>
                <span className="note note-b">♫</span>
              </span>
              Homemade Elvis Jukebox
            </a>
          </div>
        </div>
      </section>
      <Signup />
      <section className="work-together" aria-labelledby="work-together-h">
        <h2 id="work-together-h">Work with me</h2>
        <p className="work-together-note">
          Start free on your own, or we can work together.
        </p>
        <a
          className="portal"
          {...newTab}
          href="https://onlinesourdough.com/"
          {...hint("onlinesourdough")}
        >
          <div
            className="room"
            style={{
              backgroundImage: "url(/assets/prep-" + theme + ".webp)",
            }}
          >
            <WalkInCounter prep theme={theme} />
          </div>
          <div className="threshold">
            <h3>
              <FamilyMark brand="onlinesourdough" /> Step into the shop
            </h3>
            <span>
              onlinesourdough.com <ArrowIcon />
            </span>
          </div>
          <p>
            My girlfriend bakes real sourdough. I stole her method for how
            businesses run on their own data and context. Step into the shop for
            the full menu and stories.
          </p>
        </a>
        <div className="ways ways-gateway">
          <a
            {...newTab}
            href="https://onlinesourdough.com/fermentary/"
            {...hint("onlinesourdough")}
          >
            <img src="/assets/bakery/laptop.png" alt="" />
            <span>
              <b>The Fermentary</b>
              <small>Work 1:1 with me.</small>
            </span>
            <i>
              <ArrowIcon />
            </i>
          </a>
          <a {...newTab} href="https://starters.onlinesourdough.com/">
            <img src="/assets/bakery/notebook.png" alt="" />
            <span>
              <b>Starters</b>
              <small>A lot of free, nice stuff for your business.</small>
            </span>
            <i>
              <ArrowIcon />
            </i>
          </a>
          <a
            {...newTab}
            href="https://gustavanderson.notion.site/4336d2e17f5681cca91efe05ff16540b?pvs=105"
          >
            <img src="/assets/bakery/loom.png" alt="" />
            <span>
              <b>Complete Bakes</b>
              <small>
                Have me and Loom build it for you. Badly drawn sketches are
                welcome.
              </small>
            </span>
            <i>
              <ArrowIcon />
            </i>
          </a>
          <a {...newTab} href="https://onlinesourdough.com/stories/">
            <img src="/assets/bakery/levain.png" alt="" />
            <span>
              <b>Stories</b>
              <small>
                Real stories from my desk and founders I work with.
              </small>
            </span>
            <i>
              <ArrowIcon />
            </i>
          </a>
        </div>
      </section>
      <Media />
      <section aria-labelledby="journey">
        <h2 id="journey">Journey</h2>
        <ol className="timeline">
          <li className="now">
            <span className="date">
              Now
              {isSunday && (
                <span className="sunday-whisper"> · Probably outside.</span>
              )}
            </span>
            <h3>The guy behind onlinesourdough</h3>
            <p>
              Building my own lean business around family life, sharing real
              notes every Monday, and working 1:1 with founders who want to own
              their data, software and intelligence.
            </p>
          </li>
          {history.map(([date, title, story], i) => (
            <li key={date} {...(i === 1 ? hint("arcitai") : {})}>
              <span className="date">{date}</span>
              <h3>{title}</h3>
              <p>{story}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="work">
        <h2>Open source projects</h2>
        <Projects />
        <a
          className="more"
          {...newTab}
          href="https://github.com/gustavonline?tab=repositories"
        >
          More on GitHub <ArrowIcon />
        </a>
      </section>
      <BusinessArchitecture />
    </main>
  );
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const isSunday =
    typeof window !== "undefined" && new Date().getDay() === 0;
  return (
    <>
      <header className="controls">
        <a
          className="home-mark"
          href={home}
          aria-label={
            isArchive || isLetter ? "Back to gustavonline" : "gustavonline home"
          }
        >
          <img
            src={
              theme === "dark"
                ? "/assets/gustav-g-dark.svg"
                : "/assets/gustav-g.svg"
            }
            width="34"
            height="34"
            alt=""
          />
        </a>
        <CopyEmail address={siteData.email} />
        <button
          className="theme"
          onClick={toggleTheme}
          aria-label={
            "Switch to " + (theme === "dark" ? "light" : "dark") + " mode"
          }
        >
          {theme === "light" ? <MoonIcon /> : <SunIcon />}
        </button>
      </header>
      {isLetter ? (
        <Issue />
      ) : isArchive ? (
        <Bookshelf />
      ) : (
        <Landing theme={theme} />
      )}
      <footer className="personal-foot">
        <span>
          © {new Date().getFullYear()}{" "}
          {isLetter || isArchive ? "All rights reserved" : "Gustav Anderson"}
        </span>
        {isArchive ? (
          <a href={home}>
            Home <ArrowIcon direction="left" />
          </a>
        ) : (
          <a href={archive} {...newTab}>
            Newsletter <ArrowIcon />
          </a>
        )}
      </footer>
    </>
  );
}
