"use client";

import styles from "./ReturnToVillage.module.css";

type Props = {
  projectName: string;
  onReturn(): void;
  onDismiss(): void;
};

/**
 * A small parchment notice shown after a live project has been opened in a
 * separate tab. It is deliberately not a dialog: it does not dim or lock the
 * village, it never traps focus, and its fixed layer sits below the HUD so the
 * Places index and dialogue always paint (and win the pointer) over it. The
 * message is a polite live region; "Dismiss" is optional and "Return to the
 * village" is the explicit primary action.
 */
export default function ReturnToVillage({
  projectName,
  onReturn,
  onDismiss,
}: Props) {
  return (
    <div className={styles.chip} data-testid="return-to-village">
      <p className={styles.message} role="status" aria-live="polite">
        <strong className={styles.project}>{projectName}</strong> opened in a
        new tab. Your place in the village is saved.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onReturn}>
          Return to the village
        </button>
        <button type="button" className={styles.dismiss} onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
