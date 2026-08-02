import { z } from "zod";

export const SeveritySchema = z.enum(["low", "moderate", "high", "urgent", "unknown"]);
export const ImageClassificationSchema = z.enum([
  "wound_visible",
  "no_wound_visible",
  "unclear_image",
]);
export const ImageQualitySchema = z.enum(["good", "limited", "unusable"]);
export const RecommendedActionSchema = z.enum([
  "seek_emergency_care",
  "seek_prompt_clinical_review",
  "routine_clinical_review",
  "retake_image",
]);

export const WoundAssessmentSchema = z.object({
  imageClassification: ImageClassificationSchema,
  possibleWoundType: z.string().min(1).max(120),
  severity: SeveritySchema,
  confidence: z.number().int().min(0).max(100),
  confidenceExplanation: z.string().min(1).max(300),
  imageQuality: ImageQualitySchema,
  visibleObservations: z.array(z.string().min(1).max(180)).min(1).max(6),
  followUpQuestions: z.array(z.string().min(1).max(180)).min(3).max(6),
  redFlags: z.array(z.string().min(1).max(180)).max(5),
  recommendedAction: RecommendedActionSchema,
});

export type WoundAssessment = z.infer<typeof WoundAssessmentSchema>;
