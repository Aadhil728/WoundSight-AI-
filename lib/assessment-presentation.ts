export type AssessmentSeverity = "low" | "moderate" | "high" | "urgent" | "unknown";
export type ImageClassification = "wound_visible" | "no_wound_visible" | "unclear_image";

export const MEDICAL_DISCLAIMER =
  "AI-generated educational result — not a medical diagnosis. This assessment is based only on visible details in one image and may be incomplete or incorrect. Seek advice from a qualified healthcare professional. Seek urgent medical care for severe symptoms or immediate danger.";

export const CONFIDENCE_HELPER_TEXT =
  "This score reflects the model's confidence in its limited visual categorization. It is not a calibrated clinical probability or measure of medical accuracy.";

export const IMAGE_QUALITY_HELPER_TEXT =
  "Image quality affects how reliably visible details can be assessed.";

const severityLabels: Record<AssessmentSeverity, string> = {
  low: "Low Visual Concern",
  moderate: "Moderate Visual Concern",
  high: "High Visual Concern",
  urgent: "Urgent Visual Concern",
  unknown: "Unable to Determine",
};

const compactSeverityLabels: Record<AssessmentSeverity, string> = {
  low: "Low",
  moderate: "Moderate",
  high: "High",
  urgent: "Urgent",
  unknown: "Unknown",
};

export function formatSeverityLabel(severity: AssessmentSeverity, compact = false): string {
  const label = compact ? compactSeverityLabels[severity] : severityLabels[severity];
  return `Severity: ${label}`;
}

export function formatPossibleCategory(category: string): string {
  const normalized = category.trim();
  return /^possible\b/i.test(normalized) ? normalized : `Possible: ${normalized}`;
}

export function formatHistoryTitle(
  classification: ImageClassification,
  category: string,
): string {
  if (classification === "no_wound_visible") return "No wound visible";
  if (classification === "unclear_image") return "Image unclear";
  return formatPossibleCategory(category);
}

export function clampConfidence(confidence: number): number {
  if (!Number.isFinite(confidence)) return 0;
  return Math.min(100, Math.max(0, confidence));
}
