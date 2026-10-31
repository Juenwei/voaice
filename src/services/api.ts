const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

export async function checkBackend() {
  const response = await fetch(`${API_BASE_URL}/db-health`);

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

// export {
//   apiClient,
//   startNewGame,
//   startNewGameCourse,
//   resumeGame,
//   resumeGameCourse,
//   patchGameContent,
//   completeGameContentLevel,
//   skipGameContentLevel,
//   parseWordSyllabus,
//   createEmptySodaErrorDetail,
//   buildWordEvaluationInputsFromLevel,
//   extractFastApiErrorMessage,
//   logServerException,
//   type GameStartRequest,
//   type GameStartResponse,
//   type GameProgress,
//   type GameContentData,
//   type GameContentResponse,
//   type GameContentStatus,
//   type PatchableGameContentStatus,
//   type GameContentPatchRequest,
//   type WordEvaluationInput,
//   type ContentsWord,
//   type ContentsWordResponse,
//   type ContentsWordPhoneme,
//   type SodaErrorDetail,
//   type FastApiErrorResponse,
//   type FastApiValidationErrorItem
// } from './gameApi';
