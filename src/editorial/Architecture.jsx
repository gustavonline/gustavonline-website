import layers from "./layers.json";
import "./architecture.css";

const descriptions = {
  collab:
    "People, value streams and governance. Where I review work and make decisions.",
  agent:
    "Capabilities and execution. T3 Code runs my agents, with Pi for local models on my Z13.",
  ctx: "Data, business ontology and connected systems. My Business Operating Model in Notion keeps decisions linked to the data behind them.",
};

export function Architecture() {
  return (
    <ol
      className="architecture-map"
      aria-label="Gustav’s Business Operating Model"
    >
      {layers.map((layer) => (
        <li key={layer.id} className="arch-row" data-layer={layer.id}>
          <div className="arch-tag">
            <strong>{layer.title}</strong>
            <span>{layer.sub}</span>
          </div>
          <div className="arch-body">
            <div className="arch-card">
              <p>{descriptions[layer.id]}</p>
              <div className="tool-icons">
                {layer.tools.map(({ name, logo, href }) => (
                  <a
                    key={name}
                    className="tool-link"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    title={name}
                  >
                    <img
                      width="26"
                      height="26"
                      src={logo}
                      alt=""
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
