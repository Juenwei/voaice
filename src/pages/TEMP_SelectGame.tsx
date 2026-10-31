/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { initialChildUser } from '../data/game_mock/MockData';
import { resumeGame } from '../services/gameApi';
import type { GameProgress, GameStartRequest, GameStartResponse } from '../types/GameModels';

export type GameLauncherNavigationState =
  | ({
      mode: 'start';
    } & GameStartRequest)
  | {
      mode: 'resume';
      game_id: number;
      initialSessionResponse?: GameStartResponse;
    };

/**
 * Checks whether the returned `GameStartResponse` (and its `GameProgress`) has `status === "completed"`.
 */
function isGameSessionCompleted(response: GameStartResponse): boolean {
  const rawObj = (response ?? {}) as unknown as Record<string, unknown>;
  const unwrapped =
    rawObj.data && typeof rawObj.data === 'object' && !Array.isArray(rawObj.data)
      ? (rawObj.data as Record<string, unknown>)
      : rawObj;

  let progressObj: GameProgress | null = null;
  if (Array.isArray(unwrapped.progress)) {
    progressObj = (unwrapped.progress[0] as GameProgress | undefined) ?? null;
  } else if (unwrapped.progress && typeof unwrapped.progress === 'object') {
    progressObj = unwrapped.progress as GameProgress;
  } else if (typeof unwrapped.status === 'string') {
    progressObj = unwrapped as unknown as GameProgress;
  }

  const progressStatus = progressObj?.status ?? (unwrapped.status as string | undefined);
  if (typeof progressStatus === 'string' && progressStatus.trim().toLowerCase() === 'completed') {
    return true;
  }

  return false;
}

export default function TEMP_SelectGame() {
  const navigate = useNavigate();
  const childId = initialChildUser.id; // Mock data child_id (value: 1)

  // Section 1: Start Game inputs (ref_category: int, ref_game_id: int)
  const [refCategoryInput, setRefCategoryInput] = useState<string>('1');
  const [refGameIdInput, setRefGameIdInput] = useState<string>('1');
  const [startErrors, setStartErrors] = useState<{
    ref_category?: string;
    ref_game_id?: string;
  }>({});

  // Section 2: Resume Game input (game_id: int)
  const [gameIdInput, setGameIdInput] = useState<string>('1');
  const [resumeError, setResumeError] = useState<string | undefined>(undefined);
  const [isCheckingResume, setIsCheckingResume] = useState<boolean>(false);

  const validateIntField = (value: string, fieldLabel: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) {
      return `${fieldLabel} is required.`;
    }
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 0) {
      return `${fieldLabel} must be a non-negative integer (e.g. 1).`;
    }
    return undefined;
  };

  const handleStartGameSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const categoryErr = validateIntField(refCategoryInput, 'ref_category');
    const gameErr = validateIntField(refGameIdInput, 'ref_game_id');

    if (categoryErr || gameErr) {
      setStartErrors({
        ref_category: categoryErr,
        ref_game_id: gameErr
      });
      return;
    }

    const parsedCategory = parseInt(refCategoryInput.trim(), 10);
    const parsedGameId = parseInt(refGameIdInput.trim(), 10);

    // Map directly to GameStartRequest with child_id from mock data (1)
    const startRequestPayload: GameStartRequest = {
      ref_game_id: parsedGameId,
      child_id: childId,
      ref_category: parsedCategory
    };

    const navState: GameLauncherNavigationState = {
      mode: 'start',
      ...startRequestPayload
    };

    const search = new URLSearchParams({
      mode: 'start',
      ref_game_id: String(startRequestPayload.ref_game_id),
      ref_category: String(startRequestPayload.ref_category),
      child_id: String(startRequestPayload.child_id)
    }).toString();

    navigate(`/ingame?${search}`, { state: navState });
  };

  const handleResumeGameSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    const err = validateIntField(gameIdInput, 'game_id');
    if (err) {
      setResumeError(err);
      return;
    }

    const parsedResumeGameId = parseInt(gameIdInput.trim(), 10);
    setResumeError(undefined);
    setIsCheckingResume(true);

    try {
      // Fetch Game and GameProgress via GET /api/games/{game_id}/resume (reusing GameStartResponse)
      const sessionResponse = await resumeGame(parsedResumeGameId);

      // Check if GameProgress status is "completed"; if so, do not navigate and show error
      if (isGameSessionCompleted(sessionResponse)) {
        setResumeError(
          `Game session (game_id: ${parsedResumeGameId}) is already completed and cannot be resumed.`
        );
        return;
      }

      const navState: GameLauncherNavigationState = {
        mode: 'resume',
        game_id: parsedResumeGameId,
        initialSessionResponse: sessionResponse
      };

      const search = new URLSearchParams({
        mode: 'resume',
        game_id: String(parsedResumeGameId)
      }).toString();

      navigate(`/ingame?${search}`, { state: navState });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : `Failed to fetch game session (game_id: ${parsedResumeGameId}).`;
      setResumeError(message);
    } finally {
      setIsCheckingResume(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-gradient-to-b from-[#f8fcff] via-[#f4faff] to-[#eaf5fc] px-4 py-10 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-3xl space-y-6">
        {/* Page Header */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#e6f6ff] border border-sky-200 text-[#006875] text-xs font-extrabold uppercase tracking-wider">
            Developer Game Launcher
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#091e26] tracking-tight">
            Select or Resume Game Session
          </h1>
          <p className="text-sm sm:text-base text-[#3c494b] font-medium">
            Active Child Profile:{' '}
            <span className="font-bold text-[#006875]">
              {initialChildUser.name} (child_id: {childId})
            </span>
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* =============================================================== */}
          {/* SECTION 1: START GAME                                           */}
          {/* =============================================================== */}
          <section
            aria-labelledby="start-game-legend"
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_16px_40px_-12px_rgba(0,104,117,0.18)] border-2 border-sky-100 flex flex-col justify-between"
          >
            <form
              action="/ingame"
              method="POST"
              noValidate
              onSubmit={handleStartGameSubmit}
              className="flex flex-col h-full justify-between space-y-6"
            >
              <fieldset className="space-y-5 border-0 p-0 m-0">
                <legend
                  id="start-game-legend"
                  className="text-xl sm:text-2xl font-extrabold text-[#091e26] tracking-tight mb-1"
                >
                  1. Start New Game
                </legend>
                <p className="text-sm text-[#4a6b74] font-medium mb-4">
                  Creates a new game session via <code className="text-xs">POST /api/games/start</code> with{' '}
                  <code className="text-xs">child_id: {childId}</code>.
                </p>

                {/* Field 1: ref_category */}
                <div className="flex flex-col">
                  <label
                    htmlFor="start-ref-category"
                    className="text-sm font-bold text-[#091e26] mb-1.5"
                  >
                    Category ID (<code className="text-xs">ref_category</code>){' '}
                    <span className="text-rose-600" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="start-ref-category"
                    name="ref_category"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]+"
                    required
                    value={refCategoryInput}
                    aria-invalid={Boolean(startErrors.ref_category)}
                    aria-describedby="start-ref-category-help start-ref-category-error"
                    onChange={(e) => {
                      setRefCategoryInput(e.target.value);
                      if (startErrors.ref_category) {
                        setStartErrors((prev) => ({ ...prev, ref_category: undefined }));
                      }
                    }}
                    onBlur={(e) => {
                      const err = validateIntField(e.target.value, 'ref_category');
                      setStartErrors((prev) => ({ ...prev, ref_category: err }));
                    }}
                    className="w-full min-h-[48px] px-4 py-3 text-base text-[#091e26] bg-[#f8fcff] border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                  />
                  <span id="start-ref-category-help" className="text-xs text-slate-500 mt-1">
                    Integer ID of the category (<code className="text-[11px]">ref_category</code>).
                  </span>
                  <div id="start-ref-category-error" aria-live="polite">
                    {startErrors.ref_category && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {startErrors.ref_category}
                      </p>
                    )}
                  </div>
                </div>

                {/* Field 2: ref_game_id */}
                <div className="flex flex-col">
                  <label
                    htmlFor="start-ref-game-id"
                    className="text-sm font-bold text-[#091e26] mb-1.5"
                  >
                    Game Template ID (<code className="text-xs">ref_game_id</code>){' '}
                    <span className="text-rose-600" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="start-ref-game-id"
                    name="ref_game_id"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]+"
                    required
                    value={refGameIdInput}
                    aria-invalid={Boolean(startErrors.ref_game_id)}
                    aria-describedby="start-ref-game-help start-ref-game-error"
                    onChange={(e) => {
                      setRefGameIdInput(e.target.value);
                      if (startErrors.ref_game_id) {
                        setStartErrors((prev) => ({ ...prev, ref_game_id: undefined }));
                      }
                    }}
                    onBlur={(e) => {
                      const err = validateIntField(e.target.value, 'ref_game_id');
                      setStartErrors((prev) => ({ ...prev, ref_game_id: err }));
                    }}
                    className="w-full min-h-[48px] px-4 py-3 text-base text-[#091e26] bg-[#f8fcff] border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                  />
                  <span id="start-ref-game-help" className="text-xs text-slate-500 mt-1">
                    Integer ID of the game template (<code className="text-[11px]">ref_game_id</code>).
                  </span>
                  <div id="start-ref-game-error" aria-live="polite">
                    {startErrors.ref_game_id && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {startErrors.ref_game_id}
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              <button
                type="submit"
                className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#13ba82] hover:bg-[#0e9f6e] active:scale-98 text-white font-extrabold text-base shadow-[0_10px_24px_rgba(19,186,130,0.35)] transition-all cursor-pointer"
              >
                Start Game
              </button>
            </form>
          </section>

          {/* =============================================================== */}
          {/* SECTION 2: RESUME GAME                                          */}
          {/* =============================================================== */}
          <section
            aria-labelledby="resume-game-legend"
            className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_16px_40px_-12px_rgba(0,104,117,0.18)] border-2 border-sky-100 flex flex-col justify-between"
          >
            <form
              action="/ingame"
              method="GET"
              noValidate
              onSubmit={handleResumeGameSubmit}
              className="flex flex-col h-full justify-between space-y-6"
            >
              <fieldset className="space-y-5 border-0 p-0 m-0">
                <legend
                  id="resume-game-legend"
                  className="text-xl sm:text-2xl font-extrabold text-[#091e26] tracking-tight mb-1"
                >
                  2. Resume Game
                </legend>
                <p className="text-sm text-[#4a6b74] font-medium mb-4">
                  Resumes an existing game session via{' '}
                  <code className="text-xs">GET /api/games/&#123;game_id&#125;/resume</code>.
                </p>

                {/* Field 1: game_id */}
                <div className="flex flex-col">
                  <label
                    htmlFor="resume-game-id"
                    className="text-sm font-bold text-[#091e26] mb-1.5"
                  >
                    Game Session ID (<code className="text-xs">game_id</code>){' '}
                    <span className="text-rose-600" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="resume-game-id"
                    name="game_id"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]+"
                    required
                    value={gameIdInput}
                    aria-invalid={Boolean(resumeError)}
                    aria-describedby="resume-game-help resume-game-error"
                    onChange={(e) => {
                      setGameIdInput(e.target.value);
                      if (resumeError) {
                        setResumeError(undefined);
                      }
                    }}
                    onBlur={(e) => {
                      setResumeError(validateIntField(e.target.value, 'game_id'));
                    }}
                    className="w-full min-h-[48px] px-4 py-3 text-base text-[#091e26] bg-[#f8fcff] border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                  />
                  <span id="resume-game-help" className="text-xs text-slate-500 mt-1">
                    Integer ID of the existing game session (<code className="text-[11px]">game_id</code>).
                  </span>
                  <div id="resume-game-error" aria-live="polite">
                    {resumeError && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {resumeError}
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              <button
                type="submit"
                disabled={isCheckingResume}
                className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#0eb4c9] hover:bg-[#006875] active:scale-98 text-white font-extrabold text-base shadow-[0_10px_24px_rgba(14,180,201,0.35)] transition-all cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
              >
                {isCheckingResume ? 'Checking Session...' : 'Resume Game'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
