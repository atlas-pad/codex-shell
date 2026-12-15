import type {
  CodexCardItem,
  CodexCardRenderContext,
  CodexTabRenderContext,
  CodexTabState,
} from "../src";

export function renderDemoCard(
  card: CodexCardItem,
  ctx: CodexCardRenderContext,
) {
  if (card.cardType !== "workflow-launch") return null;
  const title = String(card.props.title ?? "Run workflow");
  const badge = String(card.props.badge ?? "");
  const meta = String(card.props.meta ?? "");
  const cta = String(card.props.cta ?? "Run");
  const launched = Boolean(card.props.launched);
  const canLaunch = !launched && ctx.isGateActive("launch-audit");

  return (
    <div className="demo-inline-card">
      <div className="demo-inline-card-head">
        <span className="demo-inline-card-title">{title}</span>
        {badge && <span className="demo-inline-card-badge">{badge}</span>}
      </div>
      {meta && <div className="demo-inline-card-meta">{meta}</div>}
      <button
        type="button"
        className={`demo-inline-card-cta${canLaunch ? " codex-demo-target-ring" : ""}`}
        disabled={!canLaunch}
        onClick={() => ctx.triggerGate("launch-audit", "run")}
      >
        {launched ? "Audit running — view tabs on right" : cta}
      </button>
    </div>
  );
}

function TraceStage({
  tab,
  ctx,
}: {
  tab: CodexTabState;
  ctx: CodexTabRenderContext;
}) {
  const mode = String(tab.state.mode ?? "before");
  const selectedFix = String(tab.state.selectedFix ?? "batch");
  const appliedFix = tab.state.appliedFix ? String(tab.state.appliedFix) : null;
  const waitingDecision = ctx.isGateActive("pick-fix");

  const isAfter = mode === "after";
  const inventoryMs = !isAfter ? 610 : appliedFix === "cache" ? 12 : 42;
  const totalMs = !isAfter ? 840 : appliedFix === "cache" ? 140 : 190;

  const spans = [
    { name: "auth.verifySession", ms: 28, color: "#64748b" },
    { name: "cart.loadItems", ms: 46, color: "#64748b" },
    {
      name: isAfter
        ? appliedFix === "cache"
          ? "inventory.redisGet"
          : "inventory.batchCheck"
        : "inventory.checkStock (x18)",
      ms: inventoryMs,
      color: isAfter ? "#15803d" : "#dc2626",
    },
    { name: "stripe.createIntent", ms: 112, color: "#2563eb" },
    { name: "orders.insertRow", ms: 44, color: "#64748b" },
  ];

  return (
    <div className="stage-wrap">
      <div className="stage-head">
        <div>
          <h3 className="stage-title">POST /v1/checkout · Trace Waterfall</h3>
          <p className="stage-sub">
            {isAfter
              ? "Verified after patch · 142 spans re-sampled"
              : "Production sample · N+1 query detected inside checkout loop"}
          </p>
        </div>
        <span className={`stage-metric-pill${isAfter ? " good" : ""}`}>
          p95: {totalMs}ms
        </span>
      </div>

      <div className="trace-list">
        {spans.map((span) => (
          <div key={span.name} className="trace-row">
            <span className="trace-name" title={span.name}>
              {span.name}
            </span>
            <div className="trace-bar-track">
              <div
                className="trace-bar-fill"
                style={{
                  width: `${Math.max(4, Math.round((span.ms / 650) * 100))}%`,
                  background: span.color,
                }}
              />
            </div>
            <span className="trace-ms">{span.ms}ms</span>
          </div>
        ))}
      </div>

      {!isAfter && (
        <div className="stage-decision">
          <span className="stage-decision-label">Waiting for your decision</span>
          <div className="stage-decision-options">
            <button
              type="button"
              className={`stage-opt${selectedFix === "batch" ? " selected" : ""}`}
              onClick={() => ctx.updateTabState(tab.id, { selectedFix: "batch" })}
            >
              <span className="stage-opt-title">Batch SQL Query (Recommended)</span>
              <span className="stage-opt-desc">
                Replace 18 loop queries with one WHERE sku IN (...) query. Zero infra changes.
              </span>
            </button>
            <button
              type="button"
              className={`stage-opt${selectedFix === "cache" ? " selected" : ""}`}
              onClick={() => ctx.updateTabState(tab.id, { selectedFix: "cache" })}
            >
              <span className="stage-opt-title">15s Redis Read-Through Cache</span>
              <span className="stage-opt-desc">
                Fastest read path (140ms p95), requires invalidation on stock write.
              </span>
            </button>
          </div>
          <div>
            <button
              type="button"
              className={`demo-inline-card-cta${waitingDecision ? " codex-demo-target-ring" : ""}`}
              disabled={!waitingDecision}
              onClick={() => ctx.triggerGate("pick-fix", selectedFix)}
            >
              Apply selected fix
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ContrastStage() {
  const rows = [
    { token: "--btn-secondary-fg", hex: "#94A3B8", bg: "#F8FAFC", ratio: "2.5:1", pass: false },
    { token: "--badge-muted-fg", hex: "#8B95A5", bg: "#F1F5F9", ratio: "3.1:1", pass: false },
    { token: "--input-placeholder", hex: "#9CA3AF", bg: "#FFFFFF", ratio: "2.6:1", pass: false },
    { token: "--btn-primary-fg", hex: "#FFFFFF", bg: "#14532D", ratio: "9.4:1", pass: true },
  ];

  return (
    <div className="stage-wrap">
      <div className="stage-head">
        <div>
          <h3 className="stage-title">WCAG AA Contrast Report</h3>
          <p className="stage-sub">Click &ldquo;Token Diff&rdquo; in the tab bar above to inspect the proposed patch.</p>
        </div>
        <span className="stage-metric-pill">3 failures</span>
      </div>
      <table className="audit-table">
        <thead>
          <tr>
            <th>Token</th>
            <th>Foreground</th>
            <th>Ratio</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.token}>
              <td><code>{r.token}</code></td>
              <td>
                <span className="swatch" style={{ background: r.hex }} />
                {r.hex}
              </td>
              <td>{r.ratio}</td>
              <td>
                <span className={r.pass ? "badge-pass" : "badge-fail"}>
                  {r.pass ? "AA Pass" : "AA Fail"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TokenDiffStage() {
  return (
    <div className="stage-wrap">
      <div className="stage-head">
        <div>
          <h3 className="stage-title">Proposed Patch · design-tokens.css</h3>
          <p className="stage-sub">Brings all secondary surfaces above 4.8:1 without shifting hue.</p>
        </div>
        <span className="stage-metric-pill good">4.8:1+ AA</span>
      </div>
      <div className="diff-box">
        <div className="diff-line diff-del">- --btn-secondary-fg: #94a3b8; /* 2.5:1 */</div>
        <div className="diff-line diff-add">+ --btn-secondary-fg: #334155; /* 8.6:1 */</div>
        <div className="diff-line diff-del">- --badge-muted-fg: #8b95a5;   /* 3.1:1 */</div>
        <div className="diff-line diff-add">+ --badge-muted-fg: #475569;   /* 6.4:1 */</div>
        <div className="diff-line diff-del">- --input-placeholder: #9ca3af; /* 2.6:1 */</div>
        <div className="diff-line diff-add">+ --input-placeholder: #64748b; /* 4.8:1 */</div>
      </div>
    </div>
  );
}

function PrototypeStage({
  tab,
  ctx,
}: {
  tab: CodexTabState;
  ctx: CodexTabRenderContext;
}) {
  const popoverOpen = Boolean(tab.state.popoverOpen);
  const compact = Boolean(tab.state.toolbarCompact);
  const waitingComment = ctx.isGateActive("send-comment");

  const bars = [
    { day: "D1", pct: 64 },
    { day: "D3", pct: 55 },
    { day: "D7", pct: 42 },
    { day: "D14", pct: 34 },
    { day: "D30", pct: 29 },
  ];

  return (
    <div className="stage-wrap">
      <div className="proto-kpis">
        <div className="proto-kpi">
          <div className="proto-kpi-label">Day-1 Retention</div>
          <div className="proto-kpi-val">64.2%</div>
        </div>
        <div className="proto-kpi">
          <div className="proto-kpi-label">Day-7 Retention</div>
          <div className="proto-kpi-val">41.8%</div>
        </div>
        <div className="proto-kpi">
          <div className="proto-kpi-label">Weekly Active Teams</div>
          <div className="proto-kpi-val">1,284</div>
        </div>
      </div>

      <div
        className={`proto-toolbar-zone${compact ? " compact" : ""}${waitingComment && !popoverOpen ? " codex-demo-target-ring" : ""}`}
        onClick={() => {
          if (!compact && !popoverOpen) {
            ctx.updateTabState(tab.id, { popoverOpen: true });
          }
        }}
      >
        <span className={`proto-zone-tag${compact ? " done" : ""}`}>
          {compact ? "Patched · Filter Toolbar" : "Click Area #1 · Filter Toolbar"}
        </span>
        <div className="proto-pills">
          {compact ? (
            <>
              <span className="proto-pill">Search...</span>
              <span className="proto-pill">Filters (3) v</span>
              <span className="proto-pill">Export CSV</span>
            </>
          ) : (
            <>
              <span className="proto-pill">Search...</span>
              <span className="proto-pill">Channel: All v</span>
              <span className="proto-pill">Platform: Web/iOS v</span>
              <span className="proto-pill">Version: v2.4 v</span>
              <span className="proto-pill">Region: APAC v</span>
              <span className="proto-pill">Cohort: New v</span>
              <span className="proto-pill">Export CSV</span>
            </>
          )}
        </div>

        {popoverOpen && !compact && (
          <div
            className="proto-popover"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="proto-popover-msg">
              <span className="proto-mention">@Codex</span>
              These 6 stacked filter pills eat two rows and squish the chart. Collapse them into a single Filters (3) dropdown.
            </p>
            <button
              type="button"
              className="demo-inline-card-cta codex-demo-target-ring"
              onClick={() => ctx.triggerGate("send-comment", "compact")}
            >
              Send comment to Codex
            </button>
          </div>
        )}
      </div>

      <div className="proto-chart">
        <div className="stage-title" style={{ fontSize: 14 }}>
          Weekly Retention Curve (D1 -&gt; D30)
        </div>
        <div className="proto-bars" style={{ height: compact ? 156 : 112 }}>
          {bars.map((b) => (
            <div key={b.day} className="proto-bar-col">
              <span style={{ fontSize: 11, color: "#64748b" }}>{b.pct}%</span>
              <div
                className={`proto-bar${compact ? " expanded" : ""}`}
                style={{ height: `${b.pct}%` }}
              />
              <span style={{ fontSize: 11, color: "#475569" }}>{b.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function renderDemoTab(tab: CodexTabState, ctx: CodexTabRenderContext) {
  if (tab.surface === "trace") return <TraceStage tab={tab} ctx={ctx} />;
  if (tab.surface === "contrast") return <ContrastStage />;
  if (tab.surface === "diff") return <TokenDiffStage />;
  if (tab.surface === "prototype") return <PrototypeStage tab={tab} ctx={ctx} />;
  return null;
}
