import {
  ArrowRight,
  Bell,
  Check,
  MessageSquare,
  MoreHorizontal,
  X,
} from "lucide-react";
import type {
  CodexShellDecisionComment,
  CodexShellDecisionCopy,
  CodexShellDecisionOption,
} from "./types";

export function CodexDecisionComment<
  TOption extends CodexShellDecisionOption = CodexShellDecisionOption,
>({
  comment,
  copy,
  left,
  top,
  open,
  activeStep,
  draftOptionId,
  approvedOptionId,
  onToggle,
  onSelectDraft,
  onAccept,
  onClose,
}: {
  comment: CodexShellDecisionComment<TOption>;
  copy: CodexShellDecisionCopy;
  left: number;
  top: number;
  open: boolean;
  activeStep: number;
  draftOptionId: string;
  approvedOptionId: string | null;
  onToggle: () => void;
  onSelectDraft: (id: string) => void;
  onAccept: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className="codex-demo-pin-anchor"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      <button
        type="button"
        className={`codex-demo-comment-pin${approvedOptionId ? " approved" : " pending"}${activeStep === 2 ? " codex-demo-target-ring" : ""}`}
        aria-label="Open Codex decision comment"
        aria-expanded={open}
        onClick={onToggle}
      >
        {approvedOptionId ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <MessageSquare size={14} aria-hidden="true" />
        )}
        {!approvedOptionId && !open && (
          <span className="codex-demo-pin-label">{copy.oneDecision}</span>
        )}
      </button>

      {open && (
        <div
          className="codex-demo-atlas-comment codex-demo-enter"
          role="dialog"
          aria-label="Decision comment"
        >
          <div className="atlas-c-topbar">
            <span className="atlas-c-resolve">
              <span className="atlas-c-toggle" aria-hidden="true" />
              <span>{copy.resolve}</span>
            </span>
            <div className="atlas-c-dots" aria-hidden="true">
              <span className="dot gray" />
              <span className="dot amber active" />
              <span className="dot red" />
            </div>
            <span className="atlas-c-icon" aria-hidden="true">
              <Bell size={13} />
            </span>
            <span className="atlas-c-icon" aria-hidden="true">
              <MoreHorizontal size={13} />
            </span>
            <button
              type="button"
              className="atlas-c-close"
              aria-label="Close comment"
              onClick={onClose}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>

          <p className="atlas-c-proposal">{comment.proposal}</p>

          <div className="atlas-c-decision-box">
            <div
              className={`atlas-c-waiting${approvedOptionId ? " approved" : ""}`}
            >
              {approvedOptionId ? copy.approved : copy.waitingForYou}
            </div>

            <div className="atlas-c-options">
              {comment.options.map((opt) => {
                const selected = (approvedOptionId ?? draftOptionId) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!!approvedOptionId}
                    className={`atlas-c-option${selected ? " selected" : ""}`}
                    onClick={() => onSelectDraft(opt.id)}
                  >
                    <span className="atlas-c-option-copy">
                      <strong>{opt.label}</strong>
                      {opt.recommended && (
                        <span className="atlas-c-rec">{copy.recommended}</span>
                      )}
                      <span className="atlas-c-desc">{opt.description}</span>
                    </span>
                    <span
                      className={`atlas-c-radio${selected ? " checked" : ""}`}
                      aria-hidden="true"
                    >
                      {selected && <Check size={11} />}
                    </span>
                  </button>
                );
              })}
            </div>

            {!approvedOptionId && (
              <div className="atlas-c-actions">
                <button
                  type="button"
                  className={`atlas-c-accept${activeStep === 3 ? " codex-demo-target-ring" : ""}`}
                  onClick={onAccept}
                >
                  {copy.accept}
                </button>
                <button
                  type="button"
                  className="atlas-c-dismiss"
                  onClick={onClose}
                >
                  {copy.dismiss}
                </button>
              </div>
            )}
          </div>

          <div className="atlas-c-footer" aria-hidden="true">
            <span className="atlas-c-discuss">
              <MessageSquare size={12} />
              <span>{copy.discussInChat}</span>
            </span>
            <ArrowRight size={13} />
          </div>
        </div>
      )}
    </div>
  );
}

export function CodexInlineDecisionCard<
  TOption extends CodexShellDecisionOption = CodexShellDecisionOption,
>({
  comment,
  copy,
  brandLabel,
  locateLabel = "Show in side panel",
  draftOptionId,
  approvedOptionId,
  canAccept,
  onSelectDraft,
  onAccept,
  onFocusBoard,
}: {
  comment: CodexShellDecisionComment<TOption>;
  copy: CodexShellDecisionCopy;
  brandLabel?: string;
  locateLabel?: string;
  draftOptionId: string;
  approvedOptionId: string | null;
  canAccept: boolean;
  onSelectDraft: (id: string) => void;
  onAccept: () => void;
  onFocusBoard?: () => void;
}) {
  return (
    <div
      className="codex-inline-decision-card codex-demo-enter"
      role="region"
      aria-label={brandLabel ? `${brandLabel} decision` : "Inline decision"}
    >
      <div className="codex-inline-decision-head">
        <span className="codex-inline-decision-brand">
          <span
            className={`codex-inline-decision-dot${approvedOptionId ? " approved" : ""}`}
            aria-hidden="true"
          />
          {brandLabel && <span>{brandLabel}</span>}
        </span>
        <span
          className={`codex-inline-decision-badge${approvedOptionId ? " approved" : ""}`}
        >
          {approvedOptionId ? copy.approved : copy.waitingForYou}
        </span>
        {onFocusBoard && (
          <button
            type="button"
            className="codex-inline-decision-locate"
            onClick={onFocusBoard}
            title={locateLabel}
            aria-label={locateLabel}
          >
            <MessageSquare size={12} aria-hidden="true" />
          </button>
        )}
      </div>

      <p className="atlas-c-proposal">{comment.proposal}</p>

      <div className="atlas-c-options">
        {comment.options.map((opt) => {
          const selected = (approvedOptionId ?? draftOptionId) === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!!approvedOptionId}
              className={`atlas-c-option${selected ? " selected" : ""}`}
              onClick={() => onSelectDraft(opt.id)}
            >
              <span className="atlas-c-option-copy">
                <strong>{opt.label}</strong>
                {opt.recommended && (
                  <span className="atlas-c-rec">{copy.recommended}</span>
                )}
                <span className="atlas-c-desc">{opt.description}</span>
              </span>
              <span
                className={`atlas-c-radio${selected ? " checked" : ""}`}
                aria-hidden="true"
              >
                {selected && <Check size={11} />}
              </span>
            </button>
          );
        })}
      </div>

      {!approvedOptionId && (
        <div className="atlas-c-actions">
          <button
            type="button"
            className="atlas-c-accept"
            disabled={!canAccept}
            onClick={onAccept}
          >
            {copy.accept}
          </button>
        </div>
      )}
    </div>
  );
}
