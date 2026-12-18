import layers from "./layers.json";
import "./architecture.css";

const descriptions = {
  collab: "Where I review work and make decisions.",
  agent:
    "T3 Code runs my agents. I use Pi to run local models on my ROG Flow Z13.",
  ctx: "My Business Operating Model in Notion connects decisions to the data behind them.",
};
export function Architecture() {
  return (
    <ol
      className="architecture-map"
      aria-label="Gustav’s data and context architecture"
    >
      {layers.map((layer) => (
        <li key={layer.id}>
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
