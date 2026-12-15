import { useEffect, useMemo, useRef, useState } from "react";
import type { CodexShellSection } from "./types";

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function useStreamedCount(
  totalUnits: number,
  key: string,
  opts?: {
    charsPerTick?: number;
    intervalMs?: number;
    onProgress?: () => void;
    onDone?: () => void;
  },
) {
  const charsPerTick = opts?.charsPerTick ?? 2;
  const intervalMs = opts?.intervalMs ?? 24;
  const onProgressRef = useRef(opts?.onProgress);
  const onDoneRef = useRef(opts?.onDone);
  onProgressRef.current = opts?.onProgress;
  onDoneRef.current = opts?.onDone;

  const [count, setCount] = useState(() =>
    prefersReducedMotion() ? totalUnits : 0,
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setCount(totalUnits);
      onDoneRef.current?.();
      return;
    }
    setCount(0);
    let current = 0;
    const id = window.setInterval(() => {
      current = Math.min(totalUnits, current + charsPerTick);
      setCount(current);
      onProgressRef.current?.();
      if (current >= totalUnits) {
        window.clearInterval(id);
        onDoneRef.current?.();
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [key, totalUnits, charsPerTick, intervalMs]);

  return { count, done: count >= totalUnits };
}

export function StreamingText({
  text,
  charsPerTick = 2,
  intervalMs = 24,
  onProgress,
  onDone,
}: {
  text: string;
  charsPerTick?: number;
  intervalMs?: number;
  onProgress?: () => void;
  onDone?: () => void;
}) {
  const units = useMemo(() => Array.from(text), [text]);
  const { count, done } = useStreamedCount(units.length, text, {
    charsPerTick,
    intervalMs,
    onProgress,
    onDone,
  });

  return (
    <>
      {units.slice(0, count).join("")}
      {!done && <span className="codex-stream-caret" aria-hidden="true" />}
    </>
  );
}

export function StreamingMessageSections({
  sections,
  charsPerTick = 3,
  intervalMs = 22,
  onProgress,
  onDone,
}: {
  sections: readonly CodexShellSection[];
  charsPerTick?: number;
  intervalMs?: number;
  onProgress?: () => void;
  onDone?: () => void;
}) {
  const { totalUnits, signature } = useMemo(() => {
    let total = 0;
    const parts: string[] = [];
    for (const s of sections) {
      if (s.heading) {
        total += Array.from(s.heading).length;
        parts.push(s.heading);
      }
      for (const p of s.paragraphs ?? []) {
        total += Array.from(p).length;
        parts.push(p);
      }
      for (const b of s.bullets ?? []) {
        if (b.lead) {
          total += Array.from(b.lead).length + 2;
          parts.push(b.lead);
        }
        total += Array.from(b.text).length;
        parts.push(b.text);
      }
    }
    return { totalUnits: total, signature: parts.join("|") };
  }, [sections]);

  const { count, done } = useStreamedCount(totalUnits, signature, {
    charsPerTick,
    intervalMs,
    onProgress,
    onDone,
  });

  let remaining = count;
  const take = (value: string): { text: string; active: boolean } => {
    if (remaining <= 0) return { text: "", active: false };
    const chars = Array.from(value);
    if (remaining >= chars.length) {
      remaining -= chars.length;
      return { text: value, active: false };
    }
    const slice = chars.slice(0, remaining).join("");
    remaining = 0;
    return { text: slice, active: !done };
  };

  return (
    <div className="codex-demo-sections">
      {sections.map((section, idx) => {
        if (remaining <= 0) return null;
        const heading = section.heading ? take(section.heading) : null;
        const paragraphs = (section.paragraphs ?? [])
          .map((p) => take(p))
          .filter((p) => p.text.length > 0 || p.active);
        const bullets = (section.bullets ?? [])
          .map((b) => {
            if (remaining <= 0) return null;
            const lead = b.lead ? take(`${b.lead}: `) : null;
            const text = take(b.text);
            if (!lead?.text && !text.text && !lead?.active && !text.active)
              return null;
            return { lead, text };
          })
          .filter((b): b is NonNullable<typeof b> => b !== null);

        if (!heading?.text && paragraphs.length === 0 && bullets.length === 0)
          return null;

        return (
          <div key={idx} className="codex-demo-section-block">
            {heading && heading.text && (
              <div className="codex-demo-section-heading">
                {heading.text}
                {heading.active && (
                  <span className="codex-stream-caret" aria-hidden="true" />
                )}
              </div>
            )}
            {paragraphs.map((p, pIdx) => (
              <p key={pIdx}>
                {p.text}
                {p.active && (
                  <span className="codex-stream-caret" aria-hidden="true" />
                )}
              </p>
            ))}
            {bullets.length > 0 && (
              <ul>
                {bullets.map((b, bIdx) => (
                  <li key={bIdx}>
                    {b.lead && b.lead.text && (
                      <strong>
                        {b.lead.text}
                        {b.lead.active && (
                          <span
                            className="codex-stream-caret"
                            aria-hidden="true"
                          />
                        )}
                      </strong>
                    )}
                    {b.text.text}
                    {b.text.active && (
                      <span
                        className="codex-stream-caret"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
