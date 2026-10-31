/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

/* ========================================================================= */
/* 1. LEVEL FLASHCARD & MASCOT VECTOR ILLUSTRATIONS                          */
/* ========================================================================= */

// export const AppleIllustration: React.FC<{ className?: string }> = ({ className = 'w-72 h-72' }) => (
//   <div className={`relative flex items-center justify-center ${className}`}>
//     <div className="absolute inset-0 bg-[#e11d48]/20 rounded-full blur-3xl pointer-events-none anim-apple-glow" />
//     <svg className="w-full h-full drop-shadow-[0_18px_24px_rgba(225,29,72,0.22)]" fill="none" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
//       {/* Leaf */}
//       <path d="M125 50C122 28 138 12 156 8C157 24 146 41 125 50Z" fill="#10B981" />
//       <path d="M132 38C140 28 148 20 156 8" stroke="#006C49" strokeLinecap="round" strokeWidth="2.5" />
//       {/* Stem */}
//       <path d="M120 72C118 44 127 24 140 16" stroke="#684000" strokeLinecap="round" strokeWidth="7" />
//       {/* Apple Body */}
//       <path
//         d="M120 74C108 52 80 58 64 74C44 94 42 130 48 158C56 194 82 220 114 222C120 222.4 122 217 126 217C130 217 132 222.4 138 222C170 220 196 194 204 158C210 130 208 94 188 74C172 58 144 52 132 74C126 82 122 82 120 74Z"
//         fill="#E11D48"
//       />
//       {/* Highlight Crescent */}
//       <path d="M76 88C62 104 60 132 64 152C66 160 70 166 73 164C75 162 72 150 74 136C76 114 86 96 98 88C103 84 94 82 76 88Z" fill="#FFA5B5" opacity="0.65" />
//       {/* Soft Shine Dots */}
//       <circle cx="164" cy="116" fill="#FFFFFF" opacity="0.85" r="7" />
//       <circle cx="173" cy="130" fill="#FFFFFF" opacity="0.75" r="3.5" />
//     </svg>
//   </div>
// );

// export const BananaIllustration: React.FC<{ className?: string }> = ({ className = 'w-72 h-72' }) => (
//   <div className={`relative flex items-center justify-center ${className}`}>
//     <div className="absolute inset-0 bg-[#f59e0b]/20 rounded-full blur-3xl pointer-events-none" />
//     <svg className="w-full h-full drop-shadow-[0_18px_24px_rgba(245,158,11,0.25)]" fill="none" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
//       <path d="M40 160C50 190 120 215 175 185C195 174 210 145 205 105C202 85 190 60 178 50C170 42 160 48 165 60C175 85 180 120 155 150C125 185 75 170 55 145C45 132 35 145 40 160Z" fill="#FBBF24" />
//       <path d="M178 50C182 38 185 24 190 18C194 14 200 16 198 22C195 32 192 42 188 52" stroke="#78350F" strokeWidth="6" strokeLinecap="round" />
//       <path d="M40 160C36 166 32 172 28 178" stroke="#78350F" strokeWidth="6" strokeLinecap="round" />
//       <path d="M70 145C100 170 145 160 168 135" stroke="#FDE68A" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
//       <circle cx="150" cy="110" fill="#FFFFFF" opacity="0.6" r="6" />
//     </svg>
//   </div>
// );

// export const StarIllustration: React.FC<{ className?: string }> = ({ className = 'w-72 h-72' }) => (
//   <div className={`relative flex items-center justify-center ${className}`}>
//     <div className="absolute inset-0 bg-[#fbbf24]/30 rounded-full blur-3xl pointer-events-none" />
//     <svg className="w-full h-full drop-shadow-[0_18px_28px_rgba(251,191,36,0.35)]" fill="none" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
//       <polygon
//         points="120,20 148,82 216,88 164,134 180,202 120,166 60,202 76,134 24,88 92,82"
//         fill="url(#starGrad)"
//       />
//       {/* Cute Star Face */}
//       <circle cx="102" cy="118" fill="#78350F" r="6" />
//       <circle cx="138" cy="118" fill="#78350F" r="6" />
//       <circle cx="104" cy="116" fill="#FFFFFF" r="2" />
//       <circle cx="140" cy="116" fill="#FFFFFF" r="2" />
//       {/* Rosy Cheeks */}
//       <ellipse cx="90" cy="126" rx="6" ry="4" fill="#F87171" opacity="0.7" />
//       <ellipse cx="150" cy="126" rx="6" ry="4" fill="#F87171" opacity="0.7" />
//       {/* Big Smile */}
//       <path d="M112 128C116 136 124 136 128 128" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
//       <defs>
//         <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
//           <stop offset="0%" stopColor="#FDE68A" />
//           <stop offset="50%" stopColor="#F59E0B" />
//           <stop offset="100%" stopColor="#D97706" />
//         </linearGradient>
//       </defs>
//     </svg>
//   </div>
// );

// export const PuppyIllustration: React.FC<{ className?: string }> = ({ className = 'w-72 h-72' }) => (
//   <div className={`relative flex items-center justify-center ${className}`}>
//     <div className="absolute inset-0 bg-[#ea580c]/15 rounded-full blur-3xl pointer-events-none" />
//     <svg className="w-full h-full drop-shadow-[0_18px_24px_rgba(234,88,12,0.22)]" fill="none" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
//       {/* Ears */}
//       <ellipse cx="60" cy="110" rx="24" ry="44" fill="#9A3412" transform="rotate(-15 60 110)" />
//       <ellipse cx="180" cy="110" rx="24" ry="44" fill="#9A3412" transform="rotate(15 180 110)" />
//       {/* Head */}
//       <circle cx="120" cy="120" r="68" fill="#FDBA74" />
//       {/* Snout */}
//       <ellipse cx="120" cy="138" rx="34" ry="24" fill="#FFEDD5" />
//       {/* Nose */}
//       <ellipse cx="120" cy="128" rx="10" ry="7" fill="#431407" />
//       {/* Smile */}
//       <path d="M112 140C116 148 124 148 128 140" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
//       {/* Eyes */}
//       <circle cx="96" cy="108" r="8" fill="#431407" />
//       <circle cx="144" cy="108" r="8" fill="#431407" />
//       <circle cx="94" cy="105" r="3" fill="#FFFFFF" />
//       <circle cx="142" cy="105" r="3" fill="#FFFFFF" />
//       {/* Rosy cheeks */}
//       <circle cx="82" cy="128" r="7" fill="#F87171" opacity="0.6" />
//       <circle cx="158" cy="128" r="7" fill="#F87171" opacity="0.6" />
//     </svg>
//   </div>
// );

export const SquirrelMascotSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg className={className} fill="none" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    {/* Big Fluffy Tail */}
    <path
      d="M30 90C15 85 8 65 14 45C20 25 40 18 52 24C62 29 60 44 48 50C36 56 34 76 46 88"
      fill="#e07a22"
      stroke="#b8590c"
      strokeLinecap="round"
      strokeWidth="2.5"
    />
    <path d="M28 82C18 76 16 60 22 46C27 34 40 30 46 36" fill="#fbb040" opacity="0.7" />
    {/* Body */}
    <ellipse cx="64" cy="78" fill="#e07a22" rx="26" ry="24" />
    <ellipse cx="64" cy="80" fill="#ffedd0" rx="16" ry="18" />
    {/* Ears */}
    <polygon fill="#e07a22" points="50,42 46,26 58,34" />
    <polygon fill="#ffa580" points="50,40 48,29 55,34" />
    <polygon fill="#e07a22" points="78,42 82,26 70,34" />
    <polygon fill="#ffa580" points="78,40 80,29 73,34" />
    {/* Head */}
    <ellipse cx="64" cy="48" fill="#e07a22" rx="22" ry="19" />
    <ellipse cx="53" cy="54" fill="#ffedd0" rx="8" ry="7" />
    <ellipse cx="75" cy="54" fill="#ffedd0" rx="8" ry="7" />
    {/* Cheerful Eyes */}
    <path d="M52 46C54 44 58 44 60 46" stroke="#2a1700" strokeLinecap="round" strokeWidth="2.5" />
    <path d="M68 46C70 44 74 44 76 46" stroke="#2a1700" strokeLinecap="round" strokeWidth="2.5" />
    {/* Rosy Cheeks */}
    <ellipse cx="49" cy="52" fill="#ff8080" opacity="0.8" rx="4" ry="2.5" />
    <ellipse cx="79" cy="52" fill="#ff8080" opacity="0.8" rx="4" ry="2.5" />
    {/* Nose & Big Grin */}
    <ellipse cx="64" cy="50" fill="#4a2500" rx="2.5" ry="2" />
    <path d="M61 54C62.5 58 65.5 58 67 54" stroke="#4a2500" strokeLinecap="round" strokeWidth="2" />
    {/* Tiny Hands Cheering */}
    <ellipse cx="50" cy="70" fill="#ffedd0" rx="4.5" ry="4" stroke="#b8590c" strokeWidth="1.5" />
    <ellipse cx="78" cy="70" fill="#ffedd0" rx="4.5" ry="4" stroke="#b8590c" strokeWidth="1.5" />
  </svg>
);

// export const LevelIllustrationPicker: React.FC<{ imageName: string; className?: string }> = ({ imageName, className }) => {
//   switch (imageName.toLowerCase()) {
//     case 'banana':
//       return <BananaIllustration className={className} />;
//     case 'star':
//       return <StarIllustration className={className} />;
//     case 'puppy':
//       return <PuppyIllustration className={className} />;
//     case 'apple':
//     default:
//       return <AppleIllustration className={className} />;
//   }
// };

/* ========================================================================= */
/* 2. REWARD, OVERLAY & STAGE VECTOR GRAPHICS                                */
/* ========================================================================= */

/**
 * Flying star vector used in FlyingStarsAnimation
 */
export const FlyingStarSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    width="100%"
    height="100%"
    fill="#fea619"
    stroke="#f59e0b"
    strokeWidth="1.2"
    strokeLinejoin="round"
    xmlns="http://www.w3.org/2000/svg"
  >
    <polygon points="12,1.5 15.3,8.3 22.8,9.4 17.4,14.7 18.7,22.2 12,18.7 5.3,22.2 6.6,14.7 1.2,9.4 8.7,8.3" />
  </svg>
);

/**
 * Golden Trophy & Crowned Mascot Vector Art used in CourseCompletionOverlay
 */
export const GoldenTrophySvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full drop-shadow-xl' }) => (
  <svg className={className} viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
    {/* Laurel Wreath */}
    <path d="M38,108 C32,68 58,32 88,24 C80,36 80,52 86,66 C68,70 48,86 38,108 Z" fill="#10b981" opacity="0.95" />
    <path d="M162,108 C168,68 142,32 112,24 C120,36 120,52 114,66 C132,70 152,86 162,108 Z" fill="#10b981" opacity="0.95" />
    {/* Trophy Cup */}
    <path d="M60,60 L140,60 C140,116 125,132 100,136 C75,132 60,116 60,60 Z" fill="url(#goldenCupGrad)" />
    {/* Handles */}
    <path d="M60,75 C38,75 32,106 62,112 C57,104 55,84 64,79 Z" fill="#f59e0b" />
    <path d="M140,75 C162,75 168,106 138,112 C143,104 145,84 136,79 Z" fill="#f59e0b" />
    {/* Pedestal */}
    <rect fill="#f59e0b" height="26" rx="4" width="16" x="92" y="132" />
    <rect fill="#b45309" height="22" rx="10" width="68" x="66" y="156" />
    <rect fill="#92400e" height="14" rx="6" width="54" x="73" y="160" />
    {/* Star Emblem */}
    <circle cx="100" cy="94" fill="#ffffff" r="22" />
    <circle cx="100" cy="94" fill="#fef3c7" r="18" />
    <polygon fill="#f59e0b" points="100,80 104,89 114,90 106,97 109,107 100,101 91,107 94,97 86,90 96,89" />
    {/* Crowned Mascot Ears Peeking */}
    <path d="M48,46 C42,22 66,26 69,50 Z" fill="#f97316" />
    <path d="M52,43 C48,30 63,33 65,47 Z" fill="#fed7aa" />
    <path d="M152,46 C158,22 134,26 131,50 Z" fill="#f97316" />
    <path d="M148,43 C152,30 137,33 135,47 Z" fill="#fed7aa" />
    {/* Golden Crown */}
    <polygon fill="#fcd34d" points="84,40 88,26 100,34 112,26 116,40" stroke="#f59e0b" strokeWidth="2" />
    <circle cx="88" cy="25" fill="#ef4444" r="2.5" />
    <circle cx="100" cy="33" fill="#06b6d4" r="2.5" />
    <circle cx="112" cy="25" fill="#ef4444" r="2.5" />
    <defs>
      <linearGradient id="goldenCupGrad" x1="0%" x2="100%" y1="0%" y2="100%">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="35%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
  </svg>
);

/**
 * Circular level progress ring SVG used in CourseCompletionOverlay
 */
export const LevelProgressRingSvg: React.FC<{ className?: string }> = ({
  className = 'w-full h-full transform -rotate-90'
}) => (
  <svg className={className} viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
    <path
      className="text-slate-100"
      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
    />
    <path
      className="text-emerald-500"
      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
      fill="none"
      stroke="currentColor"
      strokeDasharray="100, 100"
      strokeLinecap="round"
      strokeWidth="3.8"
    />
  </svg>
);

/**
 * Clinician Articulation Demonstration Character Vector used in ItemSplashCard
 */
export const ClinicianArticulationVector: React.FC<{ targetPhoneme?: string }> = ({
  targetPhoneme = '/æ/'
}) => (
  <div className="relative flex flex-col items-center justify-center">
    {/* Articulation target halo */}
    <div className="relative w-48 h-48 sm:w-60 sm:h-60 rounded-full border-4 border-dashed border-[#0eb4c9]/70 animate-[spin_12s_linear_infinite] flex items-center justify-center">
      <div className="w-36 h-36 rounded-full bg-[#9defff]/30 blur-md animate-pulse" />
    </div>

    {/* Vector demonstration character */}
    <div className="absolute flex flex-col items-center">
      <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-b from-[#ffe4d6] to-[#fed7aa] border-4 border-white shadow-lg flex flex-col items-center justify-center overflow-hidden">
        <svg className="w-full h-full" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Smiling eyes */}
          <path d="M36 48C40 42 46 42 50 48" stroke="#684000" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M70 48C74 42 80 42 84 48" stroke="#684000" strokeWidth="3.5" strokeLinecap="round" />
          {/* Soft cheeks */}
          <ellipse cx="32" cy="60" rx="6" ry="3.5" fill="#f87171" opacity="0.45" />
          <ellipse cx="88" cy="60" rx="6" ry="3.5" fill="#f87171" opacity="0.45" />
          {/* Mouth articulating syllable */}
          <rect
            x="38"
            y="64"
            width="44"
            height="28"
            rx="14"
            fill="#dc2626"
            stroke="#991b1b"
            strokeWidth="3"
            className="animate-pulse"
          />
          <rect x="49" y="75" width="22" height="11" rx="5.5" fill="#fca5a5" />
        </svg>
      </div>
      {/* Lip position badge */}
      <div className="mt-3 px-3 py-1 bg-white/90 rounded-full text-xs font-bold text-[#006875] shadow-sm border border-[#0eb4c9]/40">
        Target Phoneme: {targetPhoneme}
      </div>
    </div>
  </div>
);

/* ========================================================================= */
/* 3. CONSOLIDATED VECTOR UI ICONS                                           */
/* ========================================================================= */

export type VectorIconName =
  | 'check'
  | 'play_arrow'
  | 'pause'
  | 'mic'
  | 'volume_up'
  | 'record_voice_over'
  | 'arrow_forward'
  | 'verified'
  | 'sync'
  | 'music_note'
  | 'graphic_eq'
  | 'segment'
  | 'format_quote'
  | 'short_text'
  | 'tune'
  | 'close'
  | 'timer'
  | 'dashboard'
  | 'auto_awesome'
  | 'hourglass_top'
  | 'play_circle'
  | 'expand_more'
  | 'terminal'
  | 'star'
  | 'workspace_premium'
  | 'military_tech'
  | 'home'
  | 'replay'
  | 'check_circle'
  | 'backpack'
  | 'pets'
  | 'rocket_launch'
  | 'cloud_sync'
  | 'video_library'
  | 'upload';

export interface VectorIconProps {
  name: VectorIconName | string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Unified VectorIcon component packing all SVG UI icons in the project into one file.
 */
export const VectorIcon: React.FC<VectorIconProps> = ({
  name,
  className = 'w-6 h-6',
  style
}) => {
  const baseClass = `inline-block shrink-0 select-none ${className}`;

  switch (name) {
    case 'check':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );

    case 'play_arrow':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M8 5.14v13.72a1 1 0 0 0 1.55.83l11-6.86a1 1 0 0 0 0-1.66l-11-6.86A1 1 0 0 0 8 5.14z" />
        </svg>
      );

    case 'pause':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4.5" height="16" rx="1.5" />
          <rect x="13.5" y="4" width="4.5" height="16" rx="1.5" />
        </svg>
      );

    case 'mic':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z" />
        </svg>
      );

    case 'volume_up':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
        </svg>
      );

    case 'record_voice_over':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="9" cy="9" r="4" />
          <path d="M9 15c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4zm7.76-9.64-1.68 1.69c.84 1.18.84 2.71 0 3.89l1.68 1.69c2.02-2.02 2.02-5.07 0-7.27zM20.07 2l-1.63 1.63c2.77 3.02 2.77 7.56 0 10.74L20.07 16c3.9-3.89 3.91-9.95 0-14z" />
        </svg>
      );

    case 'arrow_forward':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );

    case 'verified':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="m23 12-2.44-2.79.34-3.69-3.61-.82-1.89-3.2L12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12zm-12.91 4.72-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48-7.33 7.35z" />
        </svg>
      );

    case 'sync':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
          <path d="M16 16h5v5" />
        </svg>
      );

    case 'music_note':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
        </svg>
      );

    case 'graphic_eq':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z" />
        </svg>
      );

    case 'segment':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M9 18h12v-2H9v2zM3 6v2h18V6H3zm6 7h12v-2H9v2z" />
        </svg>
      );

    case 'format_quote':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z" />
        </svg>
      );

    case 'short_text':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 9h16v2H4V9zm0 4h10v2H4v-2z" />
        </svg>
      );

    case 'tune':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" />
        </svg>
      );

    case 'close':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );

    case 'timer':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9a8.994 8.994 0 0 0 7.03-14.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z" />
        </svg>
      );

    case 'dashboard':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
        </svg>
      );

    case 'auto_awesome':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="m19 9 1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z" />
        </svg>
      );

    case 'hourglass_top':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="m6 2 .01 6L10 12l-3.99 4.01L6 22h12v-6l-4-4 4-3.99V2H6zm10 14.5V20H8v-3.5l4-4 4 4z" />
        </svg>
      );

    case 'play_circle':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
        </svg>
      );

    case 'expand_more':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      );

    case 'terminal':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4 17 10 11 4 5" />
          <line x1="12" y1="19" x2="20" y2="19" />
        </svg>
      );

    case 'star':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );

    case 'workspace_premium':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M9.68 13.69 12 11.93l2.31 1.76-.88-2.85L15.75 9h-2.84L12 6.19 11.09 9H8.25l2.31 1.84-.88 2.85zM19 10c0-3.87-3.13-7-7-7s-7 3.13-7 7c0 2.79 1.64 5.2 4 6.32V23l3-2 3 2v-6.68c2.36-1.12 4-3.53 4-6.32zm-7-5c2.76 0 5 2.24 5 5s-2.24 5-5 5-5-2.24-5-5 2.24-5 5-5z" />
        </svg>
      );

    case 'military_tech':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M17 10.43V2H7v8.43c0 .35.18.68.49.86l4.18 2.51-.99 2.34-3.41.29 2.59 2.24L9.07 22 12 20.23 14.93 22l-.79-3.33 2.59-2.24-3.41-.29-.99-2.34 4.18-2.51c.31-.18.49-.51.49-.86zm-4 1.8-1 .6-1-.6V4h2v8.23z" />
        </svg>
      );

    case 'home':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
        </svg>
      );

    case 'replay':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
        </svg>
      );

    case 'check_circle':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
        </svg>
      );

    case 'backpack':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M20 8v12c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V8c0-1.86 1.28-3.41 3-3.86V2h3v2h4V2h3v2.14c1.72.45 3 2 3 3.86zM6 12v2h10v2h2v-4H6z" />
        </svg>
      );

    case 'pets':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <circle cx="4.5" cy="9.5" r="2.5" />
          <circle cx="9" cy="5.5" r="2.5" />
          <circle cx="15" cy="5.5" r="2.5" />
          <circle cx="19.5" cy="9.5" r="2.5" />
          <path d="M17.34 14.86c-.87-1.02-1.6-1.89-2.48-2.91-.46-.54-1.05-1.08-1.75-1.32-.11-.04-.22-.07-.33-.09-.25-.04-.52-.04-.78-.04s-.53 0-.79.05c-.11.02-.22.05-.33.09-.7.24-1.28.78-1.75 1.32-.87 1.02-1.6 1.89-2.48 2.91-1.31 1.31-2.92 2.76-2.62 4.79.29 1.02 1.02 2.03 2.33 2.32.73.15 3.06-.44 5.54-.44h.18c2.48 0 4.81.58 5.54.44 1.31-.29 2.04-1.31 2.33-2.32.31-2.04-1.3-3.49-2.61-4.8z" />
        </svg>
      );

    case 'rocket_launch':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M9.19 6.35c-2.04 2.29-3.44 5.58-3.57 5.89L2 10.69l4.05-4.05c.47-.47 1.15-.68 1.81-.55l1.33.26zM11.17 17s3.74-1.55 5.89-3.7c5.4-5.4 4.5-9.62 4.21-10.57-.95-.3-5.17-1.19-10.57 4.21C8.55 9.09 7 12.83 7 12.83L11.17 17zm6.48-2.19c-2.29 2.04-5.58 3.44-5.89 3.57L13.31 22l4.05-4.05c.47-.47.68-1.15.55-1.81l-.26-1.33zM9 18c0 .83-.34 1.58-.88 2.12C6.94 21.3 2 22 2 22s.7-4.94 1.88-6.12A2.996 2.996 0 0 1 9 18zm4-9c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2z" />
        </svg>
      );

    case 'cloud_sync':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM12 17.5l-3.5-3.5h2.5v-4h2v4h2.5L12 17.5z" />
        </svg>
      );

    case 'video_library':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z" />
        </svg>
      );

    case 'upload':
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M5 20h14v-2H5v2zm0-10h4v6h6v-6h4l-7-7-7 7z" />
        </svg>
      );

    default:
      return (
        <svg className={baseClass} style={style} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
        </svg>
      );
  }
};

