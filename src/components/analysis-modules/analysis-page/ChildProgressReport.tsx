import { FileDown } from "lucide-react";

import voaiceLogo from "@/src/assets/voAIce-logo.png";
import type { ChildAnalytics, ChildProfileRow } from "@/src/types/analytics";
import AnalysisBanner from "./AnalysisBanner";
import AnalyticsDisclaimer from "./AnalyticsDisclaimer";
import "./child-progress-report.css";

interface ChildProgressReportProps {
  user: ChildProfileRow;
  analytics: ChildAnalytics;
}

const getAgeLabel = (dateOfBirth: string) => {
  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) {
    return "Age unavailable";
  }

  const now = new Date();
  let years = now.getFullYear() - birthDate.getFullYear();
  let months = now.getMonth() - birthDate.getMonth();
  if (now.getDate() < birthDate.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return `${years} yrs ${months} mos`;
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatPercent = (value: number | null) =>
  value === null || !Number.isFinite(value)
    ? "Not available"
    : `${value.toFixed(1)}%`;

const formatSyllableGroup = (value: string) => {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0) {
    return value;
  }
  return `${count} ${count === 1 ? "syllable" : "syllables"}`;
};

const ChildProgressReport = ({
  user,
  analytics,
}: ChildProgressReportProps) => {
  const handleGenerateReport = () => {
    const originalTitle = document.title;
    document.title = `voAIce - ${user.name} Progress Report`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = originalTitle;
      },
      { once: true },
    );
    window.print();
  };

  return (
    <>
      <section className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-sky-100 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:px-5">
        <div>
          <h2 className="text-base font-black text-blue-900 sm:text-lg">
            Child progress report
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Print or save a therapist-friendly snapshot as a PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateReport}
          className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:w-auto"
        >
          <FileDown aria-hidden="true" className="h-4 w-4" />
          Generate PDF report
        </button>
      </section>

      <article className="analysis-print-report">
        <div className="analysis-report-brand">
          <img src={voaiceLogo} alt="voAIce Speech Buddy" />
          <div>
            <p className="analysis-report-eyebrow">Child progress report</p>
            <h1>Speech practice summary</h1>
          </div>
          <p className="analysis-report-generated">
            Generated {new Date().toLocaleString()}
          </p>
        </div>

        <AnalysisBanner
          user={user}
          ageLabel={getAgeLabel(user.dateOfBirth)}
          enrolledDate={formatDate(user.createdAt)}
          titleId="analysis-print-banner-title"
        />

        <section className="analysis-report-section">
          <h2>Learning overview</h2>
          <div className="analysis-report-stat-grid">
            <div className="analysis-report-stat">
              <span>Categories played</span>
              <strong>
                {analytics.enrolled_programs} of {analytics.total_programs}
              </strong>
            </div>
            <div className="analysis-report-stat">
              <span>Completed games</span>
              <strong>
                {analytics.completed_games} of {analytics.total_games}
              </strong>
            </div>
            <div className="analysis-report-stat">
              <span>Game completion</span>
              <strong>{formatPercent(analytics.completion_rate)}</strong>
            </div>
            <div className="analysis-report-stat">
              <span>Overall PCC</span>
              <strong>
                {analytics.unlocked
                  ? formatPercent(analytics.overall_pcc)
                  : "Locked"}
              </strong>
            </div>
          </div>
          <p className="analysis-report-note">
            This is a snapshot of recorded practice data available when the
            report was generated. Historical trend data is not included.
          </p>
        </section>

        {analytics.unlocked ? (
          <>
            <section className="analysis-report-section">
              <h2>SODA error patterns</h2>
              <div className="analysis-report-stat-grid">
                {[
                  ["Substitution", analytics.soda.substitution],
                  ["Omission", analytics.soda.omission],
                  ["Distortion", analytics.soda.distortion],
                  ["Addition", analytics.soda.addition],
                ].map(([label, value]) => (
                  <div className="analysis-report-stat" key={label}>
                    <span>{label}</span>
                    <strong>{value}%</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="analysis-report-section">
              <h2>Target phoneme accuracy</h2>
              {analytics.phonemes.length > 0 ? (
                <table className="analysis-report-table">
                  <thead>
                    <tr>
                      <th>Phoneme</th>
                      <th>Accuracy</th>
                      <th>Correct / attempted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.phonemes.map((phoneme) => (
                      <tr key={phoneme.value}>
                        <td>{phoneme.value}</td>
                        <td>{formatPercent(phoneme.accuracy)}</td>
                        <td>
                          {phoneme.correct_occurrences} /{" "}
                          {phoneme.attempted_occurrences}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="analysis-report-note">
                  No target phoneme data is available.
                </p>
              )}
            </section>

            {analytics.groups.length > 0 && (
              <section className="analysis-report-section">
                <h2>Practice by syllable group</h2>
                {analytics.groups.map((group) => (
                  <div
                    className="analysis-report-group"
                    key={group.syllabus}
                  >
                    <h3>
                      {formatSyllableGroup(group.syllabus)} —{" "}
                      {formatPercent(group.score)}
                      <span>
                        {group.correct_consonants} /{" "}
                        {group.attempted_consonants} consonants correct
                      </span>
                    </h3>
                    {group.words.length > 0 && (
                      <table className="analysis-report-table">
                        <thead>
                          <tr>
                            <th>Word</th>
                            <th>Accuracy</th>
                            <th>Correct / attempted</th>
                            <th>Recorded phoneme errors</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.words.map((word) => (
                            <tr key={word.id}>
                              <td>{word.word}</td>
                              <td>{formatPercent(word.pcc_score)}</td>
                              <td>
                                {word.correct_consonants} /{" "}
                                {word.attempted_consonants}
                              </td>
                              <td>
                                {word.phonemes.length > 0 ? (
                                  <ul className="analysis-report-word-errors">
                                    {word.phonemes.map((phoneme, index) => (
                                      <li
                                        key={`${phoneme.sequence_order}-${index}`}
                                      >
                                        <strong>
                                          /{phoneme.value.replaceAll("/", "")}/
                                        </strong>
                                        {": "}
                                        {phoneme.error_types.length > 0
                                          ? phoneme.error_types.join(", ")
                                          : "No error recorded"}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="analysis-report-note">
                                    No phoneme error details available
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                ))}
              </section>
            )}

            <section className="analysis-report-section">
              <h2>Practice insight</h2>
              <ul>
                {(analytics.insight || "No practice insight is available.")
                  .split("\n")
                  .filter((line) => line.trim())
                  .map((line, index) => (
                    <li key={`${index}-${line}`}>{line}</li>
                  ))}
              </ul>
              <h3>Suggested next steps</h3>
              {analytics.recommendations.length > 0 ? (
                <ul>
                  {analytics.recommendations.map((step) => (
                    <li key={step.id}>
                      <strong>{step.title}</strong>
                      {step.subtitle && ` — ${step.subtitle}`}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="analysis-report-note">
                  No targeted next steps are available.
                </p>
              )}
            </section>
          </>
        ) : (
          <section className="analysis-report-section">
            <h2>Detailed articulation data</h2>
            <p>
              This section is locked until {analytics.unlock_threshold} games
              are completed. Current completed games: {analytics.completed_games}.
            </p>
          </section>
        )}

        <div className="analysis-report-disclaimer">
          <AnalyticsDisclaimer />
        </div>
      </article>
    </>
  );
};

export default ChildProgressReport;
