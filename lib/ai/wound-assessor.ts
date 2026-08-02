import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { ZodError } from "zod";
import { AppError } from "@/lib/errors";
import { PROMPT_VERSION, WOUND_SYSTEM_PROMPT } from "./prompt";
import { WoundAssessmentSchema, type WoundAssessment } from "./wound-schema";

export const AI_MODEL = process.env.OPENAI_VISION_MODEL || "gpt-5.6";

const RETRY_INSTRUCTION =
  "Return every required field. Use no_wound_visible for a valid image without a wound and unclear_image for an unusable image. Do not omit fields.";

export async function assessWoundImage(dataUrl: string): Promise<WoundAssessment> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new AppError("AI service is not configured.", 503, "AI_NOT_CONFIGURED");
  }

  const openai = new OpenAI({ apiKey });

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await openai.responses.parse({
          model: AI_MODEL,
          input: [
            { role: "system", content: WOUND_SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                {
                  type: "input_text",
                  text: `Assess this image according to prompt version ${PROMPT_VERSION}. Return only the requested structured assessment.${attempt === 1 ? ` ${RETRY_INSTRUCTION}` : ""}`,
                },
                {
                  type: "input_image",
                  image_url: dataUrl,
                  detail: "high",
                },
              ],
            },
          ],
          text: {
            format: zodTextFormat(WoundAssessmentSchema, "wound_assessment"),
          },
          max_output_tokens: 1200,
        });

        if (response.output_parsed) return response.output_parsed;
      } catch (error) {
        if (!(error instanceof ZodError)) throw error;
      }

      console.warn("Structured assessment parsing failed", {
        attempt: attempt + 1,
        model: AI_MODEL,
        promptVersion: PROMPT_VERSION,
      });
    }

    throw new AppError("The AI could not produce a valid assessment.", 502, "INVALID_AI_OUTPUT");
  } catch (error) {
    if (error instanceof AppError) throw error;

    console.error("AI assessment failed", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });

    throw new AppError(
      "The AI assessment service is temporarily unavailable. Please try again.",
      502,
      "AI_PROVIDER_ERROR",
    );
  }
}
