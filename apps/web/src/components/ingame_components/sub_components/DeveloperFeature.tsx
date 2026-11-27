import React, { useState } from 'react';
// import { playFlyingStarsAnimation } from './FlyingStarsAnimation';
// import { runUniversalLoading } from './UniversalLoadingPanel';
import { type TTSConnectorType, /*ttsConnector*/ } from '../../../utils/TtsConnector';
import {
  type VoiceRecognitionConnectorType,
  // voiceRecognitionConnector
} from '../../../utils/VoiceRecognitionConnector';
import { VectorIcon } from '../../../data/game_mock/SampleIllustration';
import type { GameState } from '../../../utils/GameStateMachine';
import {
  DEFAULT_SODA_MISTAKE_SELECTION,
  PRESET_SODA_MOCK_ERRORS,
  type SodaMistakeKey,
  type SodaMistakeSelection
} from '../../../types/GameModels';

import {
  type SpeechEvaluationOption,
  type RecordingPeriodOption,
  type BoardModeOption,
  type HintModeOption
} from '../../../services/gameRulesConfig';

export type {
  SpeechEvaluationOption,
  RecordingPeriodOption,
  BoardModeOption,
  HintModeOption
};

export interface DeveloperFeatureProps {
  speechEvaluation: SpeechEvaluationOption;
  onSpeechEvaluationChange: (option: SpeechEvaluationOption) => void;
  sodaMistakes?: SodaMistakeSelection;
  onSodaMistakesChange?: (selection: SodaMistakeSelection) => void;
  recordingPeriod: RecordingPeriodOption;
  onRecordingPeriodChange: (option: RecordingPeriodOption) => void;
  boardMode?: BoardModeOption;
  onBoardModeChange?: (option: BoardModeOption) => void;
  hintMode?: HintModeOption;
  onHintModeChange?: (option: HintModeOption) => void;
  onSkipCurrentHint?: () => void;
  currentGameState?: GameState;
  ttsConnectorType?: TTSConnectorType;
  onTtsConnectorChange?: (option: TTSConnectorType) => void;
  voiceConnectorType?: VoiceRecognitionConnectorType;
  onVoiceConnectorChange?: (option: VoiceRecognitionConnectorType) => void;
}

export const DeveloperFeature: React.FC<DeveloperFeatureProps> = ({
  speechEvaluation,
  onSpeechEvaluationChange,
  sodaMistakes = DEFAULT_SODA_MISTAKE_SELECTION,
  onSodaMistakesChange,
  recordingPeriod,
  onRecordingPeriodChange,
  boardMode = 'auto',
  onBoardModeChange,
  hintMode = 'default',
  onHintModeChange,
  onSkipCurrentHint,
  currentGameState,
  ttsConnectorType = 'localTTS',
  // onTtsConnectorChange,
  voiceConnectorType = 'localVoiceProcessing',
  // onVoiceConnectorChange
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  // const handleTestUniversalLoading = async () => {
  //   await runUniversalLoading({
  //     title: 'Speech Adventure Loading!',
  //     subtitle: 'Gathering sound bubbles and magic stars...',
  //     mascotIcon: '🐿️',
  //     checkpoints: [
  //       { label: 'Packing speech backpack...', percent: 25, icon: 'backpack' },
  //       { label: 'Waking up cheerful squirrel...', percent: 55, icon: 'pets' },
  //       { label: 'Polishing shiny stars...', percent: 85, icon: 'auto_awesome' },
  //       { label: 'Ready to explore!', percent: 100, icon: 'rocket_launch' }
  //     ],
  //     task: async (progressNext) => {
  //       // Step 1: Wait 900ms (smooth lerp creeps toward 25%)
  //       await new Promise((r) => setTimeout(r, 900));
  //       progressNext();

  //       // Step 2: Wait 1100ms (smooth lerp creeps toward 55%)
  //       await new Promise((r) => setTimeout(r, 1100));
  //       progressNext();

  //       // Step 3: Wait 1000ms (smooth lerp creeps toward 85%)
  //       await new Promise((r) => setTimeout(r, 1000));
  //       progressNext();

  //       // Step 4: Final wrap up to 100%
  //       await new Promise((r) => setTimeout(r, 600));
  //     }
  //   });
  // };

  const evalLabels: Record<SpeechEvaluationOption, string> = {
    default: 'Default',
    always_right: 'Always right',
    always_wrong: 'Always wrong'
  };

  const periodLabels: Record<RecordingPeriodOption, string> = {
    '1s': '1 s',
    '3s': '3 s',
    default: 'Default'
  };

  const boardLabels: Record<BoardModeOption, string> = {
    auto: 'Auto',
    syllables: 'Syllables',
    sentence: 'Sentence'
  };

  const hintLabels: Record<HintModeOption, string> = {
    default: 'Default',
    skip: 'Skip Hint'
  };

  // const ttsLabels: Record<TTSConnectorType, string> = {
  //   localTTS: 'Local TTS',
  //   serverTTS: 'Server TTS'
  // };

  // const voiceLabels: Record<VoiceRecognitionConnectorType, string> = {
  //   localVoiceProcessing: 'Local Voice',
  //   serverVoiceProcessing: 'Server Voice'
  // };

  // const handleSelectTtsConnector = (opt: TTSConnectorType) => {
  //   ttsConnector.setConnector(opt);
  //   onTtsConnectorChange?.(opt);
  // };

  // const handleSelectVoiceConnector = (opt: VoiceRecognitionConnectorType) => {
  //   voiceRecognitionConnector.setConnector(opt);
  //   onVoiceConnectorChange?.(opt);
  // };

  const sodaKeys: SodaMistakeKey[] = ['substitution', 'omission', 'distortion', 'addition'];
  const activeSodaCodes = sodaKeys
    .filter((key) => sodaMistakes[key])
    .map((key) => PRESET_SODA_MOCK_ERRORS[key].code);

  const handleToggleSodaMistake = (key: SodaMistakeKey) => {
    onSodaMistakesChange?.({
      ...sodaMistakes,
      [key]: !sodaMistakes[key]
    });
  };

  const isCustomized =
    speechEvaluation !== 'default' ||
    activeSodaCodes.length > 0 ||
    recordingPeriod !== 'default' ||
    boardMode !== 'auto' ||
    hintMode !== 'default' ||
    ttsConnectorType !== 'localTTS' ||
    voiceConnectorType !== 'localVoiceProcessing';

  return (
    <aside
      aria-label="Developer Settings"
      className="fixed bottom-3 right-3 z-50 flex flex-col items-end select-none font-sans"
    >
      {/* Expanded Settings Modal Card */}
      {isOpen && (
        <div
          role="region"
          aria-label="Developer Controls Panel"
          className="mb-2 w-72 sm:w-80 max-h-[85vh] overflow-y-auto bg-[#1e293b]/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-white/20 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <VectorIcon name="tune" className="w-5 h-5 text-[#38bdf8]" />
              <span className="font-extrabold text-sm tracking-wide text-white">
                Developer Settings
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/70 hover:text-white transition-colors cursor-pointer"
              title="Close panel"
            >
              <VectorIcon name="close" className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-3 space-y-4">
            {/* Option 1: Speech Evaluation */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="record_voice_over" className="w-3.5 h-3.5 text-amber-400" />
                  Speech Evaluation
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {evalLabels[speechEvaluation]}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(['default', 'always_right', 'always_wrong'] as SpeechEvaluationOption[]).map(
                  (opt) => {
                    const isSelected = speechEvaluation === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onSpeechEvaluationChange(opt)}
                        className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                          isSelected
                            ? opt === 'always_right'
                              ? 'bg-[#10b981] text-white shadow-md'
                              : opt === 'always_wrong'
                              ? 'bg-[#ef4444] text-white shadow-md'
                              : 'bg-[#38bdf8] text-[#0f172a] shadow-md'
                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {evalLabels[opt]}
                      </button>
                    );
                  }
                )}
              </div>

              {/* SODA Mistake Picker (only when Always Wrong & Local Voice Connector) */}
              {speechEvaluation === 'always_wrong' &&
                voiceConnectorType === 'localVoiceProcessing' && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-rose-950/35 border border-rose-500/30 space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-rose-200 uppercase tracking-wider">
                        Pick SODA Mistakes (Mock)
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-mono font-bold">
                        {activeSodaCodes.length > 0 ? activeSodaCodes.join(', ') : 'None'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {sodaKeys.map((key) => {
                        const preset = PRESET_SODA_MOCK_ERRORS[key];
                        const isChecked = Boolean(sodaMistakes[key]);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleToggleSodaMistake(key)}
                            className={`flex flex-col items-start px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                              isChecked
                                ? 'bg-rose-600/80 border-rose-300 text-white shadow-sm'
                                : 'bg-black/30 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                            }`}
                            title={`${preset.label}: target=${String(preset.detail.target)}, recorded=${String(preset.detail.recorded)}`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-xs font-extrabold tracking-tight">
                                [{preset.code}] {preset.label}
                              </span>
                              <span className="text-[10px] font-bold">
                                {isChecked ? '✓' : '+'}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-mono mt-0.5 ${
                                isChecked ? 'text-rose-100' : 'text-slate-400'
                              }`}
                            >
                              {preset.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-slate-300/80 leading-tight">
                      Selected SODA errors are recorded on failed attempts and packed into{' '}
                      <code className="text-rose-200">GameContentPatchRequest</code> upon completion.
                    </p>
                  </div>
                )}
            </div>

            {/* Option 2: Recording Period */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="timer" className="w-3.5 h-3.5 text-indigo-400" />
                  Recording Period
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {periodLabels[recordingPeriod]}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(['1s', '3s', 'default'] as RecordingPeriodOption[]).map((opt) => {
                  const isSelected = recordingPeriod === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onRecordingPeriodChange(opt)}
                      className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? 'bg-[#6366f1] text-white shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {periodLabels[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Option 3: Board Mode (Auto, Syllables, Sentence) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="dashboard" className="w-3.5 h-3.5 text-emerald-400" />
                  Board UI Mode
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {boardLabels[boardMode]}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(['auto', 'syllables', 'sentence'] as BoardModeOption[]).map((opt) => {
                  const isSelected = boardMode === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onBoardModeChange?.(opt)}
                      className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? 'bg-[#10b981] text-white shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {boardLabels[opt]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Option 4: Hinting & Video Demonstration (Skip Hinting state & video player) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="video_library" className="w-3.5 h-3.5 text-orange-400" />
                  Hinting & Video
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {hintLabels[hintMode]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(['default', 'skip'] as HintModeOption[]).map((opt) => {
                  const isSelected = hintMode === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onHintModeChange?.(opt)}
                      className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? opt === 'skip'
                            ? 'bg-[#f97316] text-white shadow-md'
                            : 'bg-[#38bdf8] text-[#0f172a] shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {opt === 'skip' ? '⚡ Skip Always' : '🎬 Play Hint'}
                    </button>
                  );
                })}
              </div>

              {/* Instant Skip Current Hint / Video Action */}
              {onSkipCurrentHint && (
                <button
                  type="button"
                  onClick={onSkipCurrentHint}
                  disabled={currentGameState !== 'Hinting'}
                  className={`mt-2 w-full text-xs py-1.5 px-2.5 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
                    currentGameState === 'Hinting'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md ring-2 ring-amber-300/60 animate-pulse cursor-pointer'
                      : 'bg-white/5 text-slate-400 border border-white/10 opacity-70 cursor-not-allowed'
                  }`}
                  title={
                    currentGameState === 'Hinting'
                      ? 'Stop clinician demonstration video immediately and jump to Idle'
                      : `Hint is inactive (Game is in "${currentGameState ?? 'Idle'}" state)`
                  }
                >
                  <VectorIcon name="arrow_forward" className="w-3.5 h-3.5" />
                  <span>
                    {currentGameState === 'Hinting'
                      ? 'Skip Active Hint & Video ⏭️'
                      : `Hint Inactive (${currentGameState ?? 'Idle'})`}
                  </span>
                </button>
              )}
            </div>

            {/* Option 5: TTS Connector Delegate (localTTS vs serverTTS) */}
            {/* <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="volume_up" className="w-3.5 h-3.5 text-pink-400" />
                  TTS Connector
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {ttsLabels[ttsConnectorType]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(['localTTS', 'serverTTS'] as TTSConnectorType[]).map((opt) => {
                  const isSelected = ttsConnectorType === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectTtsConnector(opt)}
                      className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? opt === 'serverTTS'
                            ? 'bg-[#ec4899] text-white shadow-md'
                            : 'bg-[#38bdf8] text-[#0f172a] shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {ttsLabels[opt]}
                    </button>
                  );
                })}
              </div>
            </div> */}

            {/* Option 5: Voice Recognition Connector (localVoiceProcessing vs serverVoiceProcessing) */}
            {/* <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <VectorIcon name="graphic_eq" className="w-3.5 h-3.5 text-purple-400" />
                  Voice Recognition
                </label>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-mono">
                  {voiceLabels[voiceConnectorType]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 bg-black/30 p-1 rounded-xl">
                {(
                  [
                    'localVoiceProcessing',
                    'serverVoiceProcessing'
                  ] as VoiceRecognitionConnectorType[]
                ).map((opt) => {
                  const isSelected = voiceConnectorType === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectVoiceConnector(opt)}
                      className={`text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? opt === 'serverVoiceProcessing'
                            ? 'bg-[#a855f7] text-white shadow-md'
                            : 'bg-[#38bdf8] text-[#0f172a] shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {voiceLabels[opt]}
                    </button>
                  );
                })}
              </div>
            </div> */}

            {/* Test Flying Stars Animation */}
            {/* <div className="pt-1">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <VectorIcon name="auto_awesome" className="w-3.5 h-3.5 text-amber-300" />
                Test Star Rewards Animation
              </label>
              <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl">
                {[1, 3, 5].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => playFlyingStarsAnimation(count)}
                    className="text-xs py-1.5 px-1 rounded-lg font-bold transition-all text-center cursor-pointer bg-amber-500/20 hover:bg-amber-500/40 text-amber-200 border border-amber-400/30"
                  >
                    ⭐ {count} {count === 1 ? 'Star' : 'Stars'}
                  </button>
                ))}
              </div>
            </div> */}

            {/* Test Universal Loading Panel */}
            {/* <div className="pt-1">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                <VectorIcon name="hourglass_top" className="w-3.5 h-3.5 text-cyan-300" />
                Universal Loading Panel
              </label>
              <button
                type="button"
                onClick={handleTestUniversalLoading}
                className="w-full text-xs py-2 px-3 rounded-xl font-bold transition-all text-center cursor-pointer bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-400/30 flex items-center justify-center gap-2"
              >
                <VectorIcon name="play_circle" className="w-4 h-4" />
                Test Async Checkpoints (4-Step)
              </button>
            </div> */}
          </div>

          {/* Quick status summary footer */}
          <div className="mt-3.5 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>
              {speechEvaluation === 'always_right'
                ? '🟢 Force Pass'
                : speechEvaluation === 'always_wrong'
                ? `🔴 Force Retry${activeSodaCodes.length > 0 ? ` (${activeSodaCodes.join(',')})` : ''}`
                : '⚪ Normal Eval'}
            </span>
            <span className="font-mono text-slate-300">
              {hintMode === 'skip' ? '⚡ Skip Hint' : '🎬 Play Hint'}
            </span>
            <span className="font-mono text-slate-300">
              {recordingPeriod === '1s'
                ? 'Limit: 1s'
                : recordingPeriod === '3s'
                ? 'Limit: 3s'
                : 'Default'}
            </span>
          </div>
        </div>
      )}

      {/* Floating Trigger Button (Bottom-Right) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg border transition-all cursor-pointer backdrop-blur-md ${
          isOpen
            ? 'bg-[#0f172a] text-white border-white/30 ring-2 ring-[#38bdf8]/50'
            : isCustomized
            ? 'bg-[#1e293b]/90 hover:bg-[#0f172a] text-[#38bdf8] border-[#38bdf8]/60 shadow-[0_0_15px_rgba(56,189,248,0.35)]'
            : 'bg-[#1e293b]/80 hover:bg-[#1e293b] text-slate-300 border-white/15 hover:border-white/30'
        }`}
        title="Developer Feature Controls"
      >
        <VectorIcon name={isOpen ? 'expand_more' : 'terminal'} className="w-4 h-4" />
        <span className="text-xs font-bold tracking-wide">
          Dev
        </span>
        {isCustomized && (
          <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
        )}
      </button>
    </aside>
  );
};
