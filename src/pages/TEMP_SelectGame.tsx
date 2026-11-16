/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useChild } from '../context/ChildContext';
import { apiClient, getRefGameById, sanitizeGeneratedContent } from '../services/gameApi';
import type { GameProgress, GameStartRequest, GameStartResponse } from '../types/GameModels';
import type { GeneratedGameContent } from '../services/activityApi';

export type GameLauncherNavigationState =
  | ({
      mode: 'start';
      initialSessionResponse?: GameStartResponse;
    } & GameStartRequest)
  | {
      mode: 'resume';
      game_id: number;
      initialSessionResponse?: GameStartResponse;
    };

/**
 * Checks whether the server HTTP status code is in the 200s range (HTTP 200 to 208).
 */
function isHttp200Range(status: number | undefined | null): boolean {
  return typeof status === 'number' && status >= 200 && status <= 208;
}

/**
 * Extracts a descriptive error message from the response data when status is not 200-208.
 */
function getErrorMessageFromData(status: number, data: unknown): string {
  if (data && typeof data === 'object') {
    const raw = data as Record<string, unknown>;
    if (typeof raw.detail === 'string' && raw.detail.trim()) {
      return `[HTTP ${status}] ${raw.detail}`;
    }
    if (Array.isArray(raw.detail) && raw.detail.length > 0) {
      const messages = (raw.detail as Array<{ loc?: Array<string | number>; msg?: string }>).map((item) => {
        const loc = item.loc ? item.loc.join('.') : '';
        return loc ? `${loc}: ${item.msg}` : item.msg;
      });
      return `Validation Error (HTTP ${status}): ${messages.join('; ')}`;
    }
    if (typeof raw.message === 'string' && raw.message.trim()) {
      return `[HTTP ${status}] ${raw.message}`;
    }
  }
  return `Request failed with HTTP status ${status} (expected 200 to 208).`;
}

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
  const location = useLocation();
  const {
    selectedChild,
    children: childList,
    setSelectedChild,
    refreshChildren,
    loading: childLoading,
    error: childError
  } = useChild();

  const navigationState = location.state as
    | {
        ref_category?: unknown;
        ref_game_id?: unknown;
        generatedContent?: GeneratedGameContent[];
        childId?: unknown;
        child_id?: unknown;
      }
    | null;

  // Resolve active child from ChildContext, location state, localStorage, or first child in childList
  const savedChildId = typeof window !== 'undefined' ? localStorage.getItem('voaice_active_child') : null;
  const stateChildId = navigationState?.childId ?? navigationState?.child_id;

  const activeChild =
    selectedChild ??
    (stateChildId != null && stateChildId !== ''
      ? childList.find((c) => String(c.id) === String(stateChildId))
      : undefined) ??
    (savedChildId != null && savedChildId !== ''
      ? childList.find((c) => String(c.id) === String(savedChildId))
      : undefined) ??
    childList[0] ??
    null;

  // Auto-sync in ChildContext if selectedChild wasn't set but an active child exists
  useEffect(() => {
    if (!selectedChild && activeChild) {
      setSelectedChild(activeChild);
    }
  }, [selectedChild, activeChild, setSelectedChild]);

  // Debug logging to diagnose exact ChildContext return values
  useEffect(() => {
    console.log('[TEMP_SelectGame] useChild returns:', {
      selectedChild,
      childList,
      childLoading,
      childError,
      resolvedActiveChild: activeChild,
      savedChildId,
      stateChildId
    });
  }, [selectedChild, childList, childLoading, childError, activeChild, savedChildId, stateChildId]);

  const childId = activeChild ? Number(activeChild.id) : null;
  const childName = activeChild?.name ?? null;
  const [currentGeneratedContent, setCurrentGeneratedContent] = useState<GeneratedGameContent[] | null>(
    () => navigationState?.generatedContent ?? null
  );
  const [isEditingJson, setIsEditingJson] = useState<boolean>(false);
  const [jsonDraft, setJsonDraft] = useState<string>(() =>
    navigationState?.generatedContent
      ? JSON.stringify(navigationState.generatedContent, null, 2)
      : ''
  );
  const [jsonParseError, setJsonParseError] = useState<string | null>(null);
  const [jsonSaveSuccess, setJsonSaveSuccess] = useState<boolean>(false);

  const hasGeneratedContent =
    Array.isArray(currentGeneratedContent) && currentGeneratedContent.length > 0;

  // Sync state if navigationState changes during navigation without cascading effect renders
  const [prevNavigationContent, setPrevNavigationContent] = useState<GeneratedGameContent[] | undefined>(
    navigationState?.generatedContent
  );
  if (navigationState?.generatedContent !== prevNavigationContent) {
    setPrevNavigationContent(navigationState?.generatedContent);
    setCurrentGeneratedContent(navigationState?.generatedContent ?? null);
    setJsonDraft(
      navigationState?.generatedContent ? JSON.stringify(navigationState.generatedContent, null, 2) : ''
    );
  }

  // JSON Preview / Editor Handlers
  const handleStartEditJson = () => {
    setJsonDraft(
      currentGeneratedContent !== null
        ? JSON.stringify(currentGeneratedContent, null, 2)
        : '[\n  {\n    "sentence": "Sample sentence",\n    "img_url": "",\n    "video_url": null,\n    "words": [\n      {\n        "word": "Sample",\n        "syllabus": ["Sam", "ple"],\n        "phonemes": []\n      }\n    ]\n  }\n]'
    );
    setJsonParseError(null);
    setJsonSaveSuccess(false);
    setIsEditingJson(true);
  };

  const handleSaveJson = () => {
    const trimmed = jsonDraft.trim();
    if (!trimmed) {
      setJsonParseError('JSON content cannot be empty.');
      return;
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        setJsonParseError('JSON content must be an array of level objects (e.g. [ { "sentence": "...", ... } ]).');
        return;
      }
      setCurrentGeneratedContent(parsed as GeneratedGameContent[]);
      setJsonDraft(JSON.stringify(parsed, null, 2));
      setIsEditingJson(false);
      setJsonParseError(null);
      setJsonSaveSuccess(true);
      setTimeout(() => setJsonSaveSuccess(false), 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
      setJsonParseError(msg);
    }
  };

  const handleCancelEditJson = () => {
    setJsonDraft(
      currentGeneratedContent !== null
        ? JSON.stringify(currentGeneratedContent, null, 2)
        : ''
    );
    setIsEditingJson(false);
    setJsonParseError(null);
  };

  // =========================================================================
  // Section 1: Production Flow State (Pre-filled & read-only)
  // =========================================================================
  const prodRefCategory = (() => {
    const categoryId = navigationState?.ref_category;
    return typeof categoryId === 'number' && Number.isSafeInteger(categoryId) && categoryId > 0
      ? String(categoryId)
      : '1';
  })();

  const prodRefGameId = (() => {
    const gameId = navigationState?.ref_game_id;
    return typeof gameId === 'number' && Number.isSafeInteger(gameId) && gameId > 0
      ? String(gameId)
      : '1';
  })();

  const [prodStartError, setProdStartError] = useState<string | undefined>(undefined);
  const [isStartingProdGame, setIsStartingProdGame] = useState<boolean>(false);

  // =========================================================================
  // Section 2: Mock Data Flow State (Packed: Create & Resume)
  // =========================================================================
  // Subsection A: Start New Mock Game inputs
  const [mockRefCategoryInput, setMockRefCategoryInput] = useState<string>('1');
  const [mockRefGameIdInput, setMockRefGameIdInput] = useState<string>('1');
  const [mockStartErrors, setMockStartErrors] = useState<{
    ref_category?: string;
    ref_game_id?: string;
  }>({});
  const [mockStartError, setMockStartError] = useState<string | undefined>(undefined);
  const [isStartingMockGame, setIsStartingMockGame] = useState<boolean>(false);

  // Subsection B: Resume Game input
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

  // =========================================================================
  // Handler 1: Production Start Game Submit
  // =========================================================================
  const handleProductionStartGame = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    let contentToSubmit = currentGeneratedContent;

    // If currently editing, auto-save the draft if valid
    if (isEditingJson) {
      const trimmed = jsonDraft.trim();
      if (!trimmed) {
        setJsonParseError('JSON content cannot be empty.');
        setProdStartError('Please provide valid JSON content before starting the game.');
        return;
      }

      try {
        const parsed = JSON.parse(trimmed);
        if (!Array.isArray(parsed)) {
          setJsonParseError('JSON content must be an array of level objects.');
          setProdStartError('Invalid JSON format: Expected an array of levels.');
          return;
        }
        contentToSubmit = parsed as GeneratedGameContent[];
        setCurrentGeneratedContent(contentToSubmit);
        setIsEditingJson(false);
        setJsonParseError(null);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
        setJsonParseError(msg);
        setProdStartError(`Cannot start game with invalid JSON: ${msg}`);
        return;
      }
    }

    if (!contentToSubmit || contentToSubmit.length === 0) {
      setProdStartError(
        'No AI-generated content available. Please select an activity first or use the Mock Data flow below.'
      );
      return;
    }

    const parsedCategory = parseInt(prodRefCategory.trim(), 10);
    const parsedGameId = parseInt(prodRefGameId.trim(), 10);

    if (!activeChild || childId === null || childId <= 0) {
      setProdStartError(
        childLoading
          ? 'Child profiles are still loading. Please wait a moment.'
          : childError
          ? `Failed to load child profiles: ${childError}`
          : 'No active child profile is available. Please select or add a child profile first.'
      );
      return;
    }

    const sanitizedContent = sanitizeGeneratedContent(contentToSubmit);
    const startRequestPayload: GameStartRequest = {
      ref_game_id: parsedGameId,
      child_id: childId,
      ref_category: parsedCategory,
      generated_content: sanitizedContent
    };

    setProdStartError(undefined);
    setIsStartingProdGame(true);

    const endpoint = '/games/start';

    try {
      console.log(`[TEMP_SelectGame Prod] POST ${endpoint} payload:`, startRequestPayload);

      const response = await apiClient.post<GameStartResponse>(endpoint, startRequestPayload, {
        headers: {
          'Content-Type': 'application/json'
        },
        validateStatus: () => true
      });

      const httpStatus = response.status;

      // Check if status is in HTTP 200 to 208 range
      if (!isHttp200Range(httpStatus)) {
        const errorMsg = getErrorMessageFromData(httpStatus, response.data);
        console.error(`[TEMP_SelectGame Prod] POST ${endpoint} failed with HTTP status ${httpStatus}:`, {
          status: response.status,
          statusText: response.statusText,
          data: response.data
        });
        setProdStartError(errorMsg);
        return; // Do NOT route to /ingame
      }

      console.log(`[TEMP_SelectGame Prod] POST ${endpoint} success (HTTP ${httpStatus}):`, response.data);

      const navState: GameLauncherNavigationState = {
        mode: 'start',
        ...startRequestPayload,
        initialSessionResponse: response.data
      };

      const search = new URLSearchParams({
        mode: 'start',
        ref_game_id: String(startRequestPayload.ref_game_id),
        ref_category: String(startRequestPayload.ref_category),
        child_id: String(startRequestPayload.child_id)
      }).toString();

      navigate(`/ingame?${search}`, { state: navState });
    } catch (error: unknown) {
      const errStatus = axios.isAxiosError(error) ? error.response?.status : undefined;
      const errData = axios.isAxiosError(error) ? error.response?.data : undefined;
      console.error(`[TEMP_SelectGame Prod] POST ${endpoint} error:`, {
        status: errStatus,
        error,
        data: errData
      });
      const message =
        errStatus !== undefined
          ? getErrorMessageFromData(errStatus, errData)
          : error instanceof Error
          ? error.message
          : 'Network error occurred while contacting game server.';
      setProdStartError(message);
    } finally {
      setIsStartingProdGame(false);
    }
  };

  // =========================================================================
  // Handler 2: Mock Start Game Submit (Fetches /api/ref-games/{game_id} first)
  // =========================================================================
  const handleMockStartGame = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const categoryErr = validateIntField(mockRefCategoryInput, 'ref_category');
    const gameErr = validateIntField(mockRefGameIdInput, 'ref_game_id');

    if (categoryErr || gameErr) {
      setMockStartErrors({
        ref_category: categoryErr,
        ref_game_id: gameErr
      });
      return;
    }

    const parsedCategory = parseInt(mockRefCategoryInput.trim(), 10);
    const parsedGameId = parseInt(mockRefGameIdInput.trim(), 10);

    if (!activeChild || childId === null || childId <= 0) {
      setMockStartError(
        childLoading
          ? 'Child profiles are still loading. Please wait a moment.'
          : childError
          ? `Failed to load child profiles: ${childError}`
          : 'No active child profile is available. Please select or add a child profile first.'
      );
      return;
    }

    setMockStartError(undefined);
    setIsStartingMockGame(true);

    try {
      // 1. Fetch template questions from FastAPI GET /api/ref-games/{game_id}
      console.log(`[TEMP_SelectGame Mock] Fetching ref game template questions for ref_game_id=${parsedGameId}...`);
      let mockQuestions: GeneratedGameContent[] = [];
      try {
        const refGameData = await getRefGameById(parsedGameId);
        if (Array.isArray(refGameData.questions)) {
          mockQuestions = refGameData.questions as GeneratedGameContent[];
        } else if (
          refGameData.questions &&
          typeof refGameData.questions === 'object' &&
          Array.isArray((refGameData.questions as { levels?: unknown }).levels)
        ) {
          mockQuestions = (refGameData.questions as { levels: GeneratedGameContent[] }).levels;
        }
        console.log(`[TEMP_SelectGame Mock] Loaded ${mockQuestions.length} questions from ref-game #${parsedGameId}.`);
      } catch (refErr: unknown) {
        const refMsg = refErr instanceof Error ? refErr.message : `RefGame #${parsedGameId} not found.`;
        setMockStartError(`Failed to load template questions: ${refMsg}`);
        return;
      }

      // 2. Construct GameStartRequest with questions from refGame
      const sanitizedMock = sanitizeGeneratedContent(mockQuestions);
      const startRequestPayload: GameStartRequest = {
        ref_game_id: parsedGameId,
        child_id: childId,
        ref_category: parsedCategory,
        generated_content: sanitizedMock
      };

      const endpoint = '/games/start';
      console.log(`[TEMP_SelectGame Mock] POST ${endpoint} payload:`, startRequestPayload);

      const response = await apiClient.post<GameStartResponse>(endpoint, startRequestPayload, {
        headers: {
          'Content-Type': 'application/json'
        },
        validateStatus: () => true
      });

      const httpStatus = response.status;

      // Check if status is in HTTP 200 to 208 range
      if (!isHttp200Range(httpStatus)) {
        const errorMsg = getErrorMessageFromData(httpStatus, response.data);
        console.error(`[TEMP_SelectGame Mock] POST ${endpoint} failed with HTTP status ${httpStatus}:`, {
          status: response.status,
          statusText: response.statusText,
          data: response.data
        });
        setMockStartError(errorMsg);
        return;
      }

      console.log(`[TEMP_SelectGame Mock] POST ${endpoint} success (HTTP ${httpStatus}):`, response.data);

      const navState: GameLauncherNavigationState = {
        mode: 'start',
        ...startRequestPayload,
        initialSessionResponse: response.data
      };

      const search = new URLSearchParams({
        mode: 'start',
        ref_game_id: String(startRequestPayload.ref_game_id),
        ref_category: String(startRequestPayload.ref_category),
        child_id: String(startRequestPayload.child_id)
      }).toString();

      navigate(`/ingame?${search}`, { state: navState });
    } catch (error: unknown) {
      const errStatus = axios.isAxiosError(error) ? error.response?.status : undefined;
      const errData = axios.isAxiosError(error) ? error.response?.data : undefined;
      console.error(`[TEMP_SelectGame Mock] POST error:`, {
        status: errStatus,
        error,
        data: errData
      });
      const message =
        errStatus !== undefined
          ? getErrorMessageFromData(errStatus, errData)
          : error instanceof Error
          ? error.message
          : 'Network error occurred while contacting game server.';
      setMockStartError(message);
    } finally {
      setIsStartingMockGame(false);
    }
  };

  // =========================================================================
  // Handler 3: Resume Game Submit
  // =========================================================================
  const handleResumeGameSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const err = validateIntField(gameIdInput, 'game_id');
    if (err) {
      setResumeError(err);
      return;
    }

    const parsedResumeGameId = parseInt(gameIdInput.trim(), 10);
    setResumeError(undefined);
    setIsCheckingResume(true);

    const endpoint = `/games/${encodeURIComponent(parsedResumeGameId)}/resume`;

    try {
      console.log(`[TEMP_SelectGame] GET ${endpoint} (game_id: ${parsedResumeGameId})`);

      const response = await apiClient.get<GameStartResponse>(endpoint, {
        validateStatus: () => true
      });

      const httpStatus = response.status;

      // Check if status is in HTTP 200 to 208 range
      if (!isHttp200Range(httpStatus)) {
        const errorMsg = getErrorMessageFromData(httpStatus, response.data);
        console.error(`[TEMP_SelectGame] GET ${endpoint} failed with HTTP status ${httpStatus}:`, {
          status: response.status,
          statusText: response.statusText,
          data: response.data
        });
        setResumeError(errorMsg);
        return; // Do NOT route to /ingame
      }

      // Check if GameProgress status is "completed"; if so, do not navigate and show error
      if (isGameSessionCompleted(response.data)) {
        const completedMsg = `Game session (game_id: ${parsedResumeGameId}) is already completed and cannot be resumed.`;
        console.error('[TEMP_SelectGame] Resume rejected: session is already completed:', response.data);
        setResumeError(completedMsg);
        return; // Do NOT route to /ingame
      }

      console.log(`[TEMP_SelectGame] GET ${endpoint} success (HTTP ${httpStatus}):`, response.data);

      const navState: GameLauncherNavigationState = {
        mode: 'resume',
        game_id: parsedResumeGameId,
        initialSessionResponse: response.data
      };

      const search = new URLSearchParams({
        mode: 'resume',
        game_id: String(parsedResumeGameId)
      }).toString();

      navigate(`/ingame?${search}`, { state: navState });
    } catch (error: unknown) {
      const errStatus = axios.isAxiosError(error) ? error.response?.status : undefined;
      const errData = axios.isAxiosError(error) ? error.response?.data : undefined;
      console.error(`[TEMP_SelectGame] GET ${endpoint} error:`, {
        status: errStatus,
        error,
        data: errData
      });
      const message =
        errStatus !== undefined
          ? getErrorMessageFromData(errStatus, errData)
          : error instanceof Error
          ? error.message
          : `Failed to fetch game session (game_id: ${parsedResumeGameId}).`;
      setResumeError(message);
    } finally {
      setIsCheckingResume(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-gradient-to-b from-[#f8fcff] via-[#f4faff] to-[#eaf5fc] px-4 py-10 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl space-y-8">
        {/* Page Header */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#e6f6ff] border border-sky-200 text-[#006875] text-xs font-extrabold uppercase tracking-wider">
            Developer Game Launcher
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#091e26] tracking-tight">
            Select or Resume Game Session
          </h1>
          <div className="text-sm sm:text-base text-[#3c494b] font-medium flex flex-wrap items-center justify-center gap-2 pt-1">
            <span>Active Child Profile:</span>
            {childLoading ? (
              <span className="inline-flex items-center gap-1.5 text-slate-500 font-semibold">
                <svg className="animate-spin h-4 w-4 text-[#006875]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Loading child profile...
              </span>
            ) : childError ? (
              <span className="inline-flex items-center gap-2 text-rose-600 font-semibold bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 text-xs sm:text-sm">
                <span>Failed to load: {childError}</span>
                <button
                  type="button"
                  onClick={() => refreshChildren()}
                  className="underline hover:text-rose-800 cursor-pointer font-bold ml-1"
                >
                  Retry
                </button>
              </span>
            ) : activeChild ? (
              <div className="inline-flex items-center gap-2">
                <span className="font-bold text-[#006875]">
                  {childName} (child_id: {childId})
                </span>
                {childList.length > 1 && (
                  <select
                    value={String(activeChild.id)}
                    onChange={(e) => {
                      const selected = childList.find((c) => String(c.id) === e.target.value);
                      if (selected) {
                        setSelectedChild(selected);
                      }
                    }}
                    className="ml-2 text-xs font-semibold bg-white border border-[#80d5e2] text-[#006875] rounded-lg px-2 py-1 shadow-xs hover:border-[#006875] focus:outline-none focus:ring-1 focus:ring-[#006875]"
                    aria-label="Switch active child"
                  >
                    {childList.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name} (ID: {c.id})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <span className="text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 text-xs sm:text-sm font-semibold">
                No child profile found.{' '}
                <Link to="/dashboard" className="underline font-bold hover:text-amber-900 ml-1">
                  Go to Dashboard
                </Link>
              </span>
            )}
          </div>
        </header>

        {/* =============================================================== */}
        {/* SECTION 1: PRODUCTION FLOW                                      */}
        {/* =============================================================== */}
        <section
          aria-labelledby="production-flow-heading"
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_16px_40px_-12px_rgba(0,104,117,0.18)] border-2 border-teal-200 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-teal-50 border border-teal-300 text-teal-800 text-xs font-bold uppercase tracking-wider mb-1">
                🚀 Production Flow
              </div>
              <h2
                id="production-flow-heading"
                className="text-2xl font-extrabold text-[#091e26] tracking-tight"
              >
                1. Production Flow (AI-Generated Content)
              </h2>
              <p className="text-sm text-[#4a6b74] font-medium mt-1">
                Uses AI-generated questions passed from the activity catalog. Values are pre-filled and locked.
              </p>
            </div>
            <Link
              to="/activity"
              className="text-xs font-bold text-[#006875] hover:text-[#004f59] underline inline-flex items-center gap-1 self-start sm:self-auto"
            >
              Browse Activities &rarr;
            </Link>
          </div>

          {!hasGeneratedContent && (
            <div
              role="alert"
              className="p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-start gap-3 text-amber-900 text-sm font-medium"
            >
              <span className="text-xl leading-none">⚠️</span>
              <div className="space-y-1">
                <p className="font-bold text-amber-950">No AI-Generated Content Found</p>
                <p className="text-xs sm:text-sm text-amber-800">
                  This page was opened directly without generated content. To launch via production flow, select an activity first on the{' '}
                  <Link to="/activity" className="underline font-bold text-amber-950 hover:text-black">
                    Activity Page
                  </Link>
                  , or use the <strong>Mock Data Flow</strong> below.
                </p>
              </div>
            </div>
          )}

          <form
            noValidate
            onSubmit={handleProductionStartGame}
            className="space-y-5"
          >
            {/* Pre-filled read-only fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Pre-filled ref_category */}
              <div className="flex flex-col">
                <label
                  htmlFor="prod-ref-category"
                  className="text-sm font-bold text-[#091e26] mb-1.5 flex items-center justify-between"
                >
                  <span>
                    Category ID (<code className="text-xs">ref_category</code>)
                  </span>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Pre-filled (Read-only)
                  </span>
                </label>
                <input
                  id="prod-ref-category"
                  name="ref_category"
                  type="text"
                  readOnly
                  disabled
                  value={prodRefCategory}
                  className="w-full min-h-[48px] px-4 py-3 text-base text-slate-700 bg-slate-100 border-2 border-slate-200 rounded-xl cursor-not-allowed select-none font-mono"
                />
              </div>

              {/* Pre-filled ref_game_id */}
              <div className="flex flex-col">
                <label
                  htmlFor="prod-ref-game-id"
                  className="text-sm font-bold text-[#091e26] mb-1.5 flex items-center justify-between"
                >
                  <span>
                    Game Template ID (<code className="text-xs">ref_game_id</code>)
                  </span>
                  <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    Pre-filled (Read-only)
                  </span>
                </label>
                <input
                  id="prod-ref-game-id"
                  name="ref_game_id"
                  type="text"
                  readOnly
                  disabled
                  value={prodRefGameId}
                  className="w-full min-h-[48px] px-4 py-3 text-base text-slate-700 bg-slate-100 border-2 border-slate-200 rounded-xl cursor-not-allowed select-none font-mono"
                />
              </div>
            </div>

            {/* JSON Preview & Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <label htmlFor={isEditingJson ? 'json-editor-textarea' : undefined} className="text-sm font-bold text-[#091e26]">
                    Generated Content JSON (<code className="text-xs">generated_content</code>)
                  </label>
                  {isEditingJson && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                      ✏️ Edit Mode
                    </span>
                  )}
                  {jsonSaveSuccess && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 animate-in fade-in duration-200">
                      ✓ Saved!
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {hasGeneratedContent
                      ? `${currentGeneratedContent?.length} item(s) loaded`
                      : 'Not available'}
                  </span>

                  {!isEditingJson ? (
                    <button
                      type="button"
                      onClick={handleStartEditJson}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg bg-sky-100 hover:bg-sky-200 active:scale-95 text-[#006875] border border-sky-300 transition-all cursor-pointer shadow-sm"
                      title="Edit generated JSON questions"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                      </svg>
                      <span>Edit JSON</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCancelEditJson}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-200 hover:bg-slate-300 active:scale-95 text-slate-700 transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveJson}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg bg-[#13ba82] hover:bg-[#0e9f6e] active:scale-95 text-white transition-all shadow-sm cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span>Save</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-slate-500">
                {isEditingJson
                  ? 'Edit the JSON array below. When finished, click Save (or Start Game) to use your updated questions.'
                  : 'This preview displays the loaded game content. Click "Edit JSON" to modify questions directly.'}
              </p>

              {jsonParseError && (
                <div
                  role="alert"
                  className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs sm:text-sm font-semibold animate-in fade-in duration-200"
                >
                  <span className="text-base leading-none">⚠️</span>
                  <span className="flex-1">JSON Syntax Error: {jsonParseError}</span>
                </div>
              )}

              {isEditingJson ? (
                <textarea
                  id="json-editor-textarea"
                  value={jsonDraft}
                  onChange={(e) => {
                    setJsonDraft(e.target.value);
                    if (jsonParseError) {
                      setJsonParseError(null);
                    }
                  }}
                  rows={20}
                  spellCheck={false}
                  className="w-full min-h-[420px] max-h-[700px] overflow-auto rounded-xl bg-slate-950 p-4 text-xs font-mono text-emerald-400 border-2 border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40 shadow-inner leading-relaxed resize-y"
                  placeholder="Enter JSON array..."
                />
              ) : (
                <pre className="min-h-[420px] max-h-[700px] overflow-auto rounded-xl bg-slate-950 p-4 text-xs font-mono text-emerald-400 border border-slate-800 shadow-inner leading-relaxed">
                  {currentGeneratedContent !== null
                    ? JSON.stringify(currentGeneratedContent, null, 2)
                    : 'No generated game content available. Open this page by selecting a game from an activity category or click "Edit JSON" to input questions manually.'}
                </pre>
              )}
            </div>

            {prodStartError && (
              <div
                role="alert"
                className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs sm:text-sm font-semibold animate-in fade-in duration-200"
              >
                <span className="text-base leading-none">⚠️</span>
                <span className="flex-1">{prodStartError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!hasGeneratedContent || isStartingProdGame}
              className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#006875] hover:bg-[#004f59] active:scale-98 text-white font-extrabold text-base shadow-[0_10px_24px_rgba(0,104,117,0.35)] transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none disabled:cursor-not-allowed"
            >
              {isStartingProdGame ? 'Starting Production Game...' : 'Start Game (Production)'}
            </button>
          </form>
        </section>

        {/* =============================================================== */}
        {/* SECTION 2: MOCK DATA FLOW (PACKED TOGETHER)                     */}
        {/* =============================================================== */}
        <section
          aria-labelledby="mock-flow-heading"
          className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_16px_40px_-12px_rgba(0,104,117,0.18)] border-2 border-sky-100 space-y-6"
        >
          <div className="border-b border-slate-100 pb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-sky-50 border border-sky-300 text-sky-800 text-xs font-bold uppercase tracking-wider mb-1">
              🧪 Mock Data Flow
            </div>
            <h2
              id="mock-flow-heading"
              className="text-2xl font-extrabold text-[#091e26] tracking-tight"
            >
              2. Mock Data Flow (Developer & Test Sandbox)
            </h2>
            <p className="text-sm text-[#4a6b74] font-medium mt-1">
              Manual testing sandbox. Start a new session by fetching template questions directly from backend, or resume an existing session with a game ID.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SUBSECTION A: START NEW MOCK GAME */}
            <div className="p-6 bg-[#f8fcff] border-2 border-sky-100 rounded-2xl flex flex-col justify-between">
              <form
                noValidate
                onSubmit={handleMockStartGame}
                className="flex flex-col h-full justify-between space-y-5"
              >
                <fieldset className="space-y-4 border-0 p-0 m-0">
                  <legend className="text-lg font-extrabold text-[#091e26] tracking-tight">
                    A. Start New Mock Game
                  </legend>
                  <p className="text-xs text-[#4a6b74] font-medium">
                    Calls <code className="text-[11px]">GET /api/ref-games/&#123;ref_game_id&#125;</code> to fetch template questions, then creates a session via <code className="text-[11px]">POST /games/start</code>.
                  </p>

                  {/* Mock ref_category input */}
                  <div className="flex flex-col">
                    <label
                      htmlFor="mock-ref-category"
                      className="text-xs font-bold text-[#091e26] mb-1"
                    >
                      Category ID (<code className="text-[11px]">ref_category</code>){' '}
                      <span className="text-rose-600" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="mock-ref-category"
                      name="ref_category"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]+"
                      required
                      value={mockRefCategoryInput}
                      aria-invalid={Boolean(mockStartErrors.ref_category)}
                      onChange={(e) => {
                        setMockRefCategoryInput(e.target.value);
                        if (mockStartErrors.ref_category) {
                          setMockStartErrors((prev) => ({ ...prev, ref_category: undefined }));
                        }
                        if (mockStartError) {
                          setMockStartError(undefined);
                        }
                      }}
                      onBlur={(e) => {
                        const err = validateIntField(e.target.value, 'ref_category');
                        setMockStartErrors((prev) => ({ ...prev, ref_category: err }));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-sm text-[#091e26] bg-white border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                    />
                    {mockStartErrors.ref_category && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {mockStartErrors.ref_category}
                      </p>
                    )}
                  </div>

                  {/* Mock ref_game_id input */}
                  <div className="flex flex-col">
                    <label
                      htmlFor="mock-ref-game-id"
                      className="text-xs font-bold text-[#091e26] mb-1"
                    >
                      Game Template ID (<code className="text-[11px]">ref_game_id</code>){' '}
                      <span className="text-rose-600" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="mock-ref-game-id"
                      name="ref_game_id"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]+"
                      required
                      value={mockRefGameIdInput}
                      aria-invalid={Boolean(mockStartErrors.ref_game_id)}
                      onChange={(e) => {
                        setMockRefGameIdInput(e.target.value);
                        if (mockStartErrors.ref_game_id) {
                          setMockStartErrors((prev) => ({ ...prev, ref_game_id: undefined }));
                        }
                        if (mockStartError) {
                          setMockStartError(undefined);
                        }
                      }}
                      onBlur={(e) => {
                        const err = validateIntField(e.target.value, 'ref_game_id');
                        setMockStartErrors((prev) => ({ ...prev, ref_game_id: err }));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-sm text-[#091e26] bg-white border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                    />
                    {mockStartErrors.ref_game_id && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {mockStartErrors.ref_game_id}
                      </p>
                    )}
                  </div>
                </fieldset>

                {mockStartError && (
                  <div
                    role="alert"
                    className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl flex items-start gap-2 text-rose-700 text-xs font-semibold animate-in fade-in duration-200"
                  >
                    <span className="text-sm leading-none">⚠️</span>
                    <span className="flex-1">{mockStartError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isStartingMockGame}
                  className="w-full min-h-[44px] py-3 px-5 rounded-2xl bg-[#13ba82] hover:bg-[#0e9f6e] active:scale-98 text-white font-extrabold text-sm shadow-[0_8px_20px_rgba(19,186,130,0.3)] transition-all cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                >
                  {isStartingMockGame ? 'Starting Mock Game...' : 'Start Mock Game'}
                </button>
              </form>
            </div>

            {/* SUBSECTION B: RESUME GAME */}
            <div className="p-6 bg-[#f8fcff] border-2 border-sky-100 rounded-2xl flex flex-col justify-between">
              <form
                noValidate
                onSubmit={handleResumeGameSubmit}
                className="flex flex-col h-full justify-between space-y-5"
              >
                <fieldset className="space-y-4 border-0 p-0 m-0">
                  <legend className="text-lg font-extrabold text-[#091e26] tracking-tight">
                    B. Resume Existing Game
                  </legend>
                  <p className="text-xs text-[#4a6b74] font-medium">
                    Resumes an existing session via <code className="text-[11px]">GET /games/&#123;game_id&#125;/resume</code>. Completed sessions cannot be resumed.
                  </p>

                  {/* game_id input */}
                  <div className="flex flex-col">
                    <label
                      htmlFor="mock-resume-game-id"
                      className="text-xs font-bold text-[#091e26] mb-1"
                    >
                      Game Session ID (<code className="text-[11px]">game_id</code>){' '}
                      <span className="text-rose-600" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="mock-resume-game-id"
                      name="game_id"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]+"
                      required
                      value={gameIdInput}
                      aria-invalid={Boolean(resumeError)}
                      onChange={(e) => {
                        setGameIdInput(e.target.value);
                        if (resumeError) {
                          setResumeError(undefined);
                        }
                      }}
                      onBlur={(e) => {
                        setResumeError(validateIntField(e.target.value, 'game_id'));
                      }}
                      className="w-full min-h-[44px] px-3 py-2 text-sm text-[#091e26] bg-white border-2 border-slate-300 rounded-xl focus:outline-none focus:border-[#0eb4c9] focus:ring-2 focus:ring-[#0eb4c9]/30 transition-colors"
                    />
                    <span className="text-[11px] text-slate-500 mt-1">
                      Integer ID of the existing game session.
                    </span>
                    {resumeError && (
                      <p className="text-xs font-bold text-rose-600 mt-1">
                        ⚠️ {resumeError}
                      </p>
                    )}
                  </div>
                </fieldset>

                {resumeError && (
                  <div
                    role="alert"
                    className="p-3 bg-rose-50 border-2 border-rose-300 rounded-xl flex items-start gap-2 text-rose-700 text-xs font-semibold animate-in fade-in duration-200"
                  >
                    <span className="text-sm leading-none">⚠️</span>
                    <span className="flex-1">{resumeError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isCheckingResume}
                  className="w-full min-h-[44px] py-3 px-5 rounded-2xl bg-[#0eb4c9] hover:bg-[#006875] active:scale-98 text-white font-extrabold text-sm shadow-[0_8px_20px_rgba(14,180,201,0.3)] transition-all cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                >
                  {isCheckingResume ? 'Checking Session...' : 'Resume Game'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
