import { prisma } from "./client";
import type { WoundAssessment } from "@/lib/ai/wound-schema";
import { clampConfidence, MEDICAL_DISCLAIMER } from "@/lib/assessment-presentation";

type CreateAssessmentInput = {
  assessment: WoundAssessment;
  imageSha256: string;
  model: string;
  promptVersion: string;
};

export async function createAssessment(input: CreateAssessmentInput) {
  const { assessment } = input;

  return prisma.assessment.create({
    data: {
      possibleWoundType: assessment.possibleWoundType,
      imageClassification: assessment.imageClassification,
      severity: assessment.severity,
      confidence: clampConfidence(assessment.confidence),
      confidenceExplanation: assessment.confidenceExplanation,
      imageQuality: assessment.imageQuality,
      visibleObservationsJson: JSON.stringify(assessment.visibleObservations),
      followUpQuestionsJson: JSON.stringify(assessment.followUpQuestions),
      redFlagsJson: JSON.stringify(assessment.redFlags),
      recommendedAction: assessment.recommendedAction,
      notDiagnosis: MEDICAL_DISCLAIMER,
      imageSha256: input.imageSha256,
      model: input.model,
      promptVersion: input.promptVersion,
    },
  });
}

export async function listRecentAssessments(limit = 10) {
  return prisma.assessment.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 25),
  });
}

export function toAssessmentResponse(record: {
  id: string;
  possibleWoundType: string;
  imageClassification?: string;
  severity: string;
  confidence: number;
  confidenceExplanation: string;
  imageQuality: string;
  visibleObservationsJson: string;
  followUpQuestionsJson: string;
  redFlagsJson: string;
  recommendedAction: string;
  notDiagnosis: string;
  model: string;
  promptVersion: string;
  createdAt: Date;
}) {
  return {
    id: record.id,
    possibleWoundType: record.possibleWoundType,
    imageClassification:
      record.imageClassification === "no_wound_visible" ||
      record.imageClassification === "unclear_image"
        ? record.imageClassification
        : "wound_visible",
    severity: record.severity,
    confidence: record.confidence,
    confidenceExplanation: record.confidenceExplanation,
    imageQuality: record.imageQuality,
    visibleObservations: JSON.parse(record.visibleObservationsJson) as string[],
    followUpQuestions: JSON.parse(record.followUpQuestionsJson) as string[],
    redFlags: JSON.parse(record.redFlagsJson) as string[],
    recommendedAction: record.recommendedAction,
    notDiagnosis: record.notDiagnosis,
    model: record.model,
    promptVersion: record.promptVersion,
    createdAt: record.createdAt.toISOString(),
  };
}
