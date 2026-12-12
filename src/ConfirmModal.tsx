import { useEffect, useId, useRef } from "react";

interface ConfirmModalProps {
  open: boolean;
  kicker: string;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  kicker,
  title,
  message,
  confirmLabel,
  cancelLabel = "Abbrechen",
  tone = "default",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const titleId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="quiz-modal-backdrop is-confirm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
      role="presentation"
    >
      <div
        aria-labelledby={titleId}
        aria-modal="true"
        className="quiz-modal is-confirm"
        role="dialog"
      >
        <button
          aria-label="Fenster schließen"
          className="quiz-modal-close"
          onClick={onCancel}
          type="button"
        >
          ✕
        </button>

        <div className="quiz-modal-body">
          <span className="quiz-kicker">{kicker}</span>
          <h3 id={titleId}>{title}</h3>
          <p>{message}</p>
          <div className="quiz-modal-actions">
            <button
              ref={cancelButtonRef}
              className="quiz-modal-secondary"
              onClick={onCancel}
              type="button"
            >
              {cancelLabel}
            </button>
            <button
              className={tone === "danger" ? "account-delete-button" : "quiz-next"}
              onClick={onConfirm}
              type="button"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
