import { useState, useEffect } from "react";
import "./copy-email.css";

export function CopyEmail({ address }) {
  const [message, set] = useState("");
  useEffect(() => {
    if (!message) return;
    const reset = setTimeout(() => set(""), 3000);
    return () => clearTimeout(reset);
  }, [message]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      set("Copied");
    } catch {
      set("Select the address to copy it");
    }
  }
  return (
    <span className="copy-email">
      <a href={"mailto:" + address}>{address}</a>
      <button
        type="button"
        onClick={copy}
        aria-label={"Copy " + address}
        title="Copy email address"
      >
        <svg
          aria-hidden="true"
          width="15"
          height="15"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          {message === "Copied" ? (
            <path d="m3 10 5 5 9-10" />
          ) : (
            <>
              <rect x="7" y="7" width="10" height="11" rx="2" />
              <path d="M4 13H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v1" />
            </>
          )}
        </svg>
      </button>
      <span role="status">{message}</span>
    </span>
  );
}
