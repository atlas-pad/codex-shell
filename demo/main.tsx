import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Check, Copy, ExternalLink } from "lucide-react";
import { CodexShellPlayer } from "../src";
import "./demo.css";
import { AGENT_PROMPT, DEMO_CHROME, DEMO_PRESETS, type DemoPreset } from "./scripts";
import { renderDemoCard, renderDemoTab } from "./stages";

function DemoApp() {
  const [activeId, setActiveId] = useState<DemoPreset["id"]>("trace");
  const [copied, setCopied] = useState(false);

  const preset =
    DEMO_PRESETS.find((item) => item.id === activeId) ?? DEMO_PRESETS[0];

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AGENT_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const promptEl = document.getElementById("agent-prompt-block");
      if (promptEl) {
        promptEl.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <div className="demo-page">
      <header className="demo-header">
        <div className="demo-header-inner">
          <div className="demo-brand">
            <a
              className="demo-brand-name"
              href="https://github.com/kagura-chen/codex-shell"
              target="_blank"
              rel="noreferrer"
            >
              codex-shell
            </a>
            <span className="demo-brand-tag">
              Interactive Codex demos for your product
            </span>
          </div>

          <div className="demo-switcher" role="tablist" aria-label="Demo scenarios">
            {DEMO_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === activeId}
                className={`demo-switch-btn${item.id === activeId ? " active" : ""}`}
                onClick={() => setActiveId(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="demo-header-actions">
            <button
              type="button"
              className="demo-btn demo-btn-primary"
              onClick={handleCopyPrompt}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Prompt copied" : "Copy Agent Prompt"}
            </button>
            <a
              className="demo-btn"
              href="https://github.com/kagura-chen/codex-shell"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </header>

      <main className="demo-main">
        <div className="demo-player-bar">
          <p className="demo-player-tagline">{preset.tagline}</p>
        </div>

        <div className="demo-shell-host">
          <CodexShellPlayer
            key={preset.id}
            scripts={[preset.script]}
            chrome={DEMO_CHROME}
            showReplayButton
            replayLabel="Replay"
            atlasTabsAriaLabel="Workspace tabs"
            renderCard={renderDemoCard}
            renderTab={renderDemoTab}
          />
        </div>

        <section id="agent-prompt-block" className="prompt-section">
          <div className="prompt-section-head">
            <div>
              <h2 className="prompt-section-title">
                Turn your own product into a demo like this
              </h2>
              <p className="prompt-section-sub">
                Paste this prompt into Codex, Claude Code, or Cursor inside your repo.
              </p>
            </div>
            <button
              type="button"
              className="demo-btn demo-btn-primary"
              onClick={handleCopyPrompt}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy Prompt"}
            </button>
          </div>
          <pre className="prompt-pre">{AGENT_PROMPT}</pre>
        </section>
      </main>
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<DemoApp />);
}
