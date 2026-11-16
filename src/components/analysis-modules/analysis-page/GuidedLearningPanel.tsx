import { BookOpenText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { getPracticeGuidance } from "@/src/services/api";
import type { PracticeGuidance } from "@/src/types/analytics";
import AnalysisBlockedTab from "./AnalysisBlockedTab";
import AnalyticsPanel from "./AnalyticsPanel";
import AnalyticsSectionHeader from "./AnalyticsSectionHeader";

interface GuidedLearningPanelProps {
  childId: number;
  isUnlocked: boolean;
}

const GuidedLearningPanel = ({
  childId,
  isUnlocked,
}: GuidedLearningPanelProps) => {
  const [guidance, setGuidance] = useState<PracticeGuidance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const request = useRef<AbortController | null>(null);

  // Fetch server-persisted guidance on mount or when child changes
  useEffect(() => {
    if (!isUnlocked) {
      setInitialLoading(false);
      return;
    }

    const controller = new AbortController();
    setInitialLoading(true);

    getPracticeGuidance(childId, controller.signal, { onlyCached: true })
      .then((cached) => {
        setGuidance(cached);
      })
      .catch(() => {
        // If checking cached guidance fails, gracefully allow manual generation
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setInitialLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [childId, isUnlocked]);

  const handleGetGuidance = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);

    try {
      const data = await getPracticeGuidance(childId, controller.signal, {
        regenerate: Boolean(guidance),
      });
      setGuidance(data);
    } catch (requestError) {
      if (requestError instanceof Error && requestError.name === "AbortError") {
        return;
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load guided learning resources."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  return (
    <AnalyticsPanel>
      <AnalyticsSectionHeader
        title="Guided Learning"
        icon={<BookOpenText className="h-5 w-5" />}
        iconClassName="bg-gradient-to-br from-indigo-400 to-violet-600 text-white"
        isUnlocked={isUnlocked}
        tooltip={{
          title: "Guided Learning",
          badge: "Source-backed practice",
          description:
            "Find learning ideas from reviewed resources, matched to this child's measured speech-practice patterns.",
          bullets: [
            "Guidance includes source citations and supports practice; it is not a diagnosis or clinical assessment.",
          ],
        }}
      />

      {isUnlocked ? (
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-black text-indigo-900">
                Learn what to practise next
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Retrieve relevant explanations and practice ideas from reviewed
                resources, based on the child&apos;s measured patterns.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGetGuidance}
              disabled={loading || initialLoading}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
            >
              <BookOpenText className="h-4 w-4" />
              {loading
                ? "Generating learning guide..."
                : initialLoading
                ? "Checking saved guide..."
                : guidance
                ? "Regenerate guide"
                : "Open learning guide"}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {error}
            </p>
          )}

          {guidance && (
            <article
              aria-live="polite"
              className="mt-4 rounded-2xl border border-indigo-100 bg-white p-4"
            >
              <h3 className="text-xs font-black text-indigo-900">
                Current learning focus
              </h3>
              <p className="mt-1 text-sm font-semibold leading-relaxed text-indigo-800">
                {guidance.target_summary}
              </p>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-black text-slate-800">
                  What the resources suggest
                </h4>
                <div className="mt-2 text-sm leading-relaxed text-slate-700">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h3: ({ children }) => (
                        <h3 className="mt-4 mb-2 text-sm font-bold text-slate-900 first:mt-0">
                          {children}
                        </h3>
                      ),
                      h4: ({ children }) => (
                        <h4 className="mt-3 mb-1.5 text-xs font-bold text-slate-900">
                          {children}
                        </h4>
                      ),
                      p: ({ children }) => (
                        <p className="mb-2.5 leading-relaxed text-slate-700 last:mb-0">
                          {children}
                        </p>
                      ),
                      ul: ({ children }) => (
                        <ul className="mb-3 space-y-1.5 pl-4 list-disc marker:text-indigo-500">
                          {children}
                        </ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="mb-3 space-y-1.5 pl-4 list-decimal marker:text-indigo-500">
                          {children}
                        </ol>
                      ),
                      li: ({ children }) => (
                        <li className="text-sm leading-relaxed text-slate-700">
                          {children}
                        </li>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-semibold text-slate-900">
                          {children}
                        </strong>
                      ),
                      em: ({ children }) => (
                        <em className="italic text-slate-600">{children}</em>
                      ),
                      hr: () => <hr className="my-4 border-slate-200" />,
                    }}
                  >
                    {guidance.answer}
                  </ReactMarkdown>
                </div>
              </div>

              {guidance.citations.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <h4 className="text-xs font-bold text-slate-700">Sources</h4>
                  {guidance.citations[0].response_generation && (
                    <p
                      className="mt-1 text-xs text-slate-600"
                      title={guidance.citations[0].regeneration_reason}
                    >
                      Response:{" "}
                      {guidance.citations[0].response_generation ===
                      "regenerated"
                        ? "Regenerated after review"
                        : "Initial generation"}
                    </p>
                  )}
                  {guidance.citations[0].regeneration_reason && (
                    <p className="mt-1 text-xs text-slate-500">
                      Review feedback:{" "}
                      {guidance.citations[0].regeneration_reason}
                    </p>
                  )}
                  <ul className="mt-1 flex flex-col gap-1">
                    {guidance.citations.map((citation) => (
                      <li
                        key={`${citation.source}:${citation.page ?? "n/a"}`}
                        className="text-xs text-indigo-700"
                      >
                        {citation.source}
                        {citation.page !== null && `, page ${citation.page}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )}
        </div>
      ) : (
        <AnalysisBlockedTab
          lockedModuletitle="Guided Learning"
          lockedConditionDesc="Complete 10 games to unlock personalized learning guidance."
        />
      )}
    </AnalyticsPanel>
  );
};

export default GuidedLearningPanel;
