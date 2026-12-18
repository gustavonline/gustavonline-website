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
        <li key={layer.id} data-layer={layer.id}>
          <div>
            <strong>{layer.title}</strong>
            <p>{descriptions[layer.id]}</p>
          </div>
          <div className="tool-icons">
            {layer.tools.map(({ name, logo }) => (
              <img
                key={name}
                width="26"
                height="26"
                src={logo}
                alt={name}
                title={name}
                loading="lazy"
              />
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}
