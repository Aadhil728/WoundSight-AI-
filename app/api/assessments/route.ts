import { NextRequest, NextResponse } from "next/server";
import { assessWoundImage, AI_MODEL } from "@/lib/ai/wound-assessor";
import { PROMPT_VERSION } from "@/lib/ai/prompt";
import {
  createAssessment,
  listRecentAssessments,
  toAssessmentResponse,
} from "@/lib/db/assessment-repository";
import { AppError } from "@/lib/errors";
import { validateImageUpload } from "@/lib/security/image-validation";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

function getClientKey(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";
}

export async function GET() {
  try {
    const records = await listRecentAssessments();
    return NextResponse.json({ assessments: records.map(toAssessmentResponse) });
  } catch (error) {
    console.error("Could not list assessments", error);
    return NextResponse.json({ error: "Could not load assessment history." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    enforceRateLimit(getClientKey(request));

    const formData = await request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      throw new AppError("An image file is required.", 400, "IMAGE_REQUIRED");
    }

    const validatedImage = await validateImageUpload(image);
    const assessment = await assessWoundImage(validatedImage.dataUrl);

    const saved = await createAssessment({
      assessment,
      imageSha256: validatedImage.sha256,
      model: AI_MODEL,
      promptVersion: PROMPT_VERSION,
    });

    return NextResponse.json({ assessment: toAssessmentResponse(saved) }, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode },
      );
    }

    console.error("Unexpected assessment error", error);
    return NextResponse.json(
      { error: "An unexpected error occurred.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
