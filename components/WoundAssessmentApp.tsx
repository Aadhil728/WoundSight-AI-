"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  clampConfidence,
  CONFIDENCE_HELPER_TEXT,
  formatPossibleCategory,
  formatHistoryTitle,
  formatSeverityLabel,
  MEDICAL_DISCLAIMER,
  type AssessmentSeverity,
  type ImageClassification,
} from "@/lib/assessment-presentation";

type Assessment = {
  id: string;
  imageClassification: ImageClassification;
  possibleWoundType: string;
  severity: AssessmentSeverity;
  confidence: number;
  confidenceExplanation: string;
  imageQuality: "good" | "limited" | "unusable";
  visibleObservations: string[];
  followUpQuestions: string[];
  redFlags: string[];
  recommendedAction: string;
  notDiagnosis: string;
  model: string;
  promptVersion: string;
  createdAt: string;
};

function AssessmentCard({ assessment }: { assessment: Assessment }) {
  const confidence = clampConfidence(assessment.confidence);
  const isWoundVisible = assessment.imageClassification === "wound_visible";
  const isNoWound = assessment.imageClassification === "no_wound_visible";
  const heading = isNoWound
    ? "No wound detected in this image"
    : assessment.imageClassification === "unclear_image"
      ? "Unable to assess this image"
      : formatPossibleCategory(assessment.possibleWoundType);
  const supportingText = isNoWound
    ? "The uploaded image does not appear to show skin or a visible wound suitable for assessment."
    : assessment.imageClassification === "unclear_image"
      ? "The image quality or framing does not allow a reliable visual assessment."
      : null;

  return (
    <article className="result-card" aria-live="polite">
      <div className="result-heading">
        <div>
          <p className="eyebrow">{isWoundVisible ? "Possible category" : "Image assessment"}</p>
          <h2 className="category-value">{heading}</h2>
          {supportingText && <p className="result-supporting-text">{supportingText}</p>}
        </div>
        <span className={`severity severity-${assessment.severity}`}>
          {formatSeverityLabel(assessment.severity)}
        </span>
      </div>

      <div className="metric-grid metric-grid-single">
        <div className="metric">
          <span>Model-estimated confidence</span>
          <strong>{confidence}%</strong>
          <div
            className="confidence-track"
            role="progressbar"
            aria-label="Model-estimated confidence"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={confidence}
          >
            <div className="confidence-value" style={{ width: `${confidence}%` }} />
          </div>
          <small>{CONFIDENCE_HELPER_TEXT}</small>
          <small className="model-confidence-explanation">
            <strong>Model context:</strong> {assessment.confidenceExplanation}
          </small>
        </div>
      </div>

      <section>
        <h3>Visible observations</h3>
        <ul>{assessment.visibleObservations.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>

      {isWoundVisible && assessment.redFlags.length > 0 && (
        <section className="warning-section">
          <h3>Potential visual red flags</h3>
          <ul>{assessment.redFlags.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      )}

      <section>
        <h3>Follow-up questions</h3>
        <ol>{assessment.followUpQuestions.map((item) => <li key={item}>{item}</li>)}</ol>
      </section>

      {!isWoundVisible && (
        <section className="recommended-action">
          <h3>Recommended action</h3>
          <p>Upload a clear close-up image of the wound area.</p>
        </section>
      )}

      <div className="disclaimer" role="note" aria-label="Medical disclaimer">
        <strong>Not a medical diagnosis</strong>
        <p>{MEDICAL_DISCLAIMER}</p>
      </div>

      <footer className="result-meta">
        <span><strong>Saved date and time:</strong> {new Date(assessment.createdAt).toLocaleString()}</span>
        <span><strong>AI model:</strong> {assessment.model}</span>
        <span><strong>Prompt version:</strong> {assessment.promptVersion}</span>
      </footer>
      <footer className="legacy-result-meta" aria-hidden="true">
        Saved {new Date(assessment.createdAt).toLocaleString()} · {assessment.model} · {assessment.promptVersion}
      </footer>
    </article>
  );
}

export default function WoundAssessmentApp() {
  const [file, setFile] = useState<File | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [history, setHistory] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inputKey, setInputKey] = useState(0);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    fetch("/api/assessments")
      .then((response) => response.json())
      .then((data) => setHistory(data.assessments || []))
      .catch(() => setHistory([]));
  }, []);

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] || null;
    setFile(selected);
    setAssessment(null);
    setError("");
  }

  function clearAssessment() {
    setFile(null);
    setAssessment(null);
    setError("");
    setInputKey((current) => current + 1);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose an image first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch("/api/assessments", { method: "POST", body });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Assessment failed.");

      setAssessment(data.assessment);
      setHistory((current) => [data.assessment, ...current.filter((item) => item.id !== data.assessment.id)].slice(0, 10));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Assessment failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="hero">
        <div className="hero-copy">
          <span className="product-mark">WoundSight AI · Interview Prototype</span>
          <h1>Visual wound assessment support</h1>
          <p>
            Upload a clear wound photo to receive a cautious visual category, severity estimate,
            and follow-up questions. This prototype does not diagnose medical conditions.
          </p>
        </div>
        <div className="safety-card">
          <strong>Safety-first design</strong>
          <span>No patient identity is requested.</span>
          <span>The uploaded image is not stored by this app.</span>
          <span>Clinical decisions require a qualified professional.</span>
        </div>
      </header>

      <div className="content-grid">
        <section className="upload-card">
          <p className="eyebrow">New assessment</p>
          <h2>Upload a wound image</h2>

          <form onSubmit={onSubmit}>
            <label className="upload-zone">
              {previewUrl ? (
                <div className="preview-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Selected wound preview" />
                  {loading && (
                    <div className="analysis-overlay">
                      <div className="analysis-visual" aria-hidden="true">
                        <span className="scan-line" />
                        <span className="scan-focus scan-focus-top-left" />
                        <span className="scan-focus scan-focus-bottom-right" />
                      </div>
                      <div className="analysis-status" role="status" aria-live="polite">
                        <strong>Analyzing image<span className="loading-dots" aria-hidden="true" /></strong>
                        <small>Checking image quality and reviewing visible details</small>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <strong>Choose a clear image</strong>
                  <span>JPEG, PNG, or WebP · maximum 5 MB</span>
                </div>
              )}
              <input
                key={inputKey}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onFileChange}
                disabled={loading}
              />
            </label>

            <div className="photo-tips">
              <strong>For a useful result:</strong>
              <span>Use good lighting, keep the wound centered, and avoid including faces or names.</span>
            </div>

            {error && <p className="error-message" role="alert">{error}</p>}

            <button type="submit" disabled={!file || loading} aria-busy={loading}>
              {loading ? "Analyzing image…" : "Generate assessment"}
            </button>
            {(file || assessment) && (
              <button
                type="button"
                className="clear-assessment-button"
                disabled={loading}
                onClick={clearAssessment}
              >
                Clear &amp; add another image
              </button>
            )}
          </form>
        </section>

        <section className="result-area">
          {assessment ? (
            <AssessmentCard assessment={assessment} />
          ) : (
            <div className="empty-state">
              <div className="empty-icon">AI</div>
              <h2>Your structured result appears here</h2>
              <p>The result includes observations, follow-up questions, confidence context, and a safety warning.</p>
            </div>
          )}
        </section>
      </div>

      <section className="history-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Database evidence</p>
            <h2>Recent saved assessments</h2>
          </div>
          <span>{history.length} record{history.length === 1 ? "" : "s"}</span>
        </div>

        {history.length === 0 ? (
          <p className="history-empty">No assessments saved yet.</p>
        ) : (
          <div className="history-list">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                className={assessment?.id === item.id ? "history-item-active" : undefined}
                aria-pressed={assessment?.id === item.id}
                onClick={() => setAssessment(item)}
              >
                <span>
                  <strong>{formatHistoryTitle(item.imageClassification, item.possibleWoundType)}</strong>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </span>
                <span className={`severity severity-${item.severity}`}>
                  {formatSeverityLabel(item.severity, true)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
