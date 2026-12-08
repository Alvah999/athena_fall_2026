import { EVIDENCE_LABELS, EVIDENCE_NOTES } from "@/lib/catalog";
import type { EvidenceStatus } from "@/types/catalog";

export default function EvidenceBadge({
  evidence,
}: {
  evidence: EvidenceStatus;
}) {
  return (
    <span
      className="evidence"
      data-evidence={evidence}
      title={EVIDENCE_NOTES[evidence]}
    >
      <span className="evidence-dot" aria-hidden="true" />
      {EVIDENCE_LABELS[evidence]}
    </span>
  );
}
