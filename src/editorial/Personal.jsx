import { media } from "./media";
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
    "I’m wrapping up my degree in IT architecture. For my final project I’m looking at which parts of running a business you can hand to an AI agent, and which decisions you’d want to keep.",
  ],
  [
    "2024–25",
    "Arc’IT AI",
    <>
      As{" "}
      <a {...newTab} href="https://arcitai.com/">
        Arc’IT AI
      </a>{" "}
      took off, I changed my mind about the consultancy. AI was making it easier
      to build software, and the people running the business already knew what
      it needed to do. I started onlinesourdough to put the tools in their
      hands.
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
    "I started gustavonline because I wanted to see how far I could take the things I’d learned running our shop. I took on web projects, played around with market data and started studying IT architecture. I was already sketching out Arc’IT AI. Back then I wanted to build a big IT consultancy.",
  ],
  [
    "2021–24",
    "Organic Universe",
    <>
      While I was still working in support, Victor and I started{" "}
      <a {...newTab} href="https://www.instagram.com/officialorganicuniverse/">
        Organic Universe
      </a>
      . Our first product was a phone case in five colours. We came up with the
      idea and designed the brand together. I took care of the technical side. I
      built our Shopify store in Liquid and connected the apps that handled
      shipping and kept track of stock. We figured out how to get the cases from
      our supplier to our customers, and found our first buyers through paid ads
      on Instagram and Facebook. We even made a deal with MAKEEN Energy so
      customers could send their old cases back for recycling.
    </>,
  ],
  [
    "2019–22",
    "From customer support to IT",
    "After high school I took a job answering customer calls. A year later I got to join the IT department. I’d help a colleague with a support ticket, test a new feature or try my hand at writing code for the web. That’s where I first saw how a company made money from the software we worked on.",
  ],
];
function Media() {
  return (
    <section className="media">
      <h2>Media</h2>
      <div>
        {media.map(({ id, label, title, action, link }) => (
          <a key={id} href={link} {...newTab}>
            <span className={id}>
              <BrandIcon name={id} />
              {label}
            </span>
            <b>{title}</b>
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
  return (
    <section className="stack">
      <h2>My business architecture</h2>
      <p>
        When I change how I work, I want all my agents to know why. Here’s how I
        connect the tools I use every day.
      </p>
      <Architecture />
      <a
        className="more"
        href="https://resources.onlinesourdough.com/architecture/"
        {...newTab}
      >
        Explore my full setup <ArrowIcon />
      </a>
    </section>
  );
}

function Projects() {
  const [filter, pick] = useState("Apps");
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
                    icon === "agentic-systems") && (
                    <sup>
                      {icon === "recorder"
                        ? "Native"
                        : icon === "openpaperdesign"
                          ? "Canvas"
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
function Landing({ theme }) {
  const activity = useRef(null);
  const [day, read] = useState(null);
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
  return (
    <main>
      <div
        className="activity"
        ref={activity}
        onPointerMove={inspect}
        onPointerDown={inspect}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") read(null);
        }}
      >
        <PixelField
          placement="top"
          motion="reveal"
          theme={theme}
          contributions={contributions}
          highlight={cue}
        />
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
          <p>Founder</p>
          <SocialLinks />
        </div>
      </section>
      <Signup />
      <section aria-labelledby="journey">
        <h2 id="journey">Journey</h2>
        <ol className="timeline">
          <li className="now">
            <span className="date">Now</span>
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
                  <FamilyMark brand="onlinesourdough" /> onlinesourdough
                </h3>
                <span>
                  Step inside <ArrowIcon />
                </span>
              </div>
              <p>
                I help founders and small teams organise their data and give AI
                the context behind their decisions.
              </p>
            </a>
            <div className="ways">
              <a
                {...newTab}
                href="https://onlinesourdough.com/fermentary/"
                {...hint("onlinesourdough")}
              >
                <img src="/assets/bakery/laptop.png" alt="" />
                <span>
                  <b>The Fermentary</b>
                  <small>Work with me 1:1</small>
                </span>
                <i>
                  <ArrowIcon />
                </i>
              </a>
              <a {...newTab} href="https://resources.onlinesourdough.com/">
                <img src="/assets/bakery/notebook.png" alt="" />
                <span>
                  <b>Resources</b>
                  <small>Explore my guides and examples</small>
                </span>
                <i>
                  <ArrowIcon />
                </i>
              </a>
              <div className="upcoming">
                <img src="/assets/bakery/loom.png" alt="" />
                <span>
                  <b>Levain</b>
                  <small>
                    A shared workspace for people and agents with access to
                    local AI.
                  </small>
                </span>
                <em>In development</em>
              </div>
            </div>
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
      <Media />
      <BusinessArchitecture />
    </main>
  );
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  return (
    <>
      <header className="controls">
        {(isArchive || isLetter) && (
          <a
            className="home-mark"
            href={home}
            aria-label="Back to gustavonline"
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
        )}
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
