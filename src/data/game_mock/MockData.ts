/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChildUser, CourseData, GameContent, MascotData, SyllablesData } from '../../types/GameModels';

export const initialChildUser = new ChildUser(
  1,
  'Aisyah',
  4,
  2,
  new Date('2026-01-15'),
  12,
  'avatar_aisyah'
);

export const initialMascotData = new MascotData(
  'mascot_squirrel',
  [
    'You can do it! ✨',
    'Say it loud & proud! 🍎',
    'Take a big breath! 🎈',
    'Ready to roar! 🦁',
    'Star explorer! ⭐',
    'Super talking! 🎉'
  ]
);

// export const initialLevels: GameContent[] = [
//   new GameContent(
//     1,
//     'Apple',
//     [
//       new SyllablesData('AP', '/æp/'),
//       new SyllablesData('PLE', '/pəl/')
//     ],
//     'apple',
//     'video_demo_apple',
//     6.0
//   ),
//   new GameContent(
//     2,
//     'Banana',
//     [
//       new SyllablesData('BA', '/bə/'),
//       new SyllablesData('NA', '/næn/'),
//       new SyllablesData('NA', '/ə/')
//     ],
//     'banana',
//     // 'video_demo_banana',
//     '',
//     8.0
//   ),
//   new GameContent(
//     3,
//     'Star',
//     [
//       new SyllablesData('STAR', '/stɑːr/')
//     ],
//     'star',
//     // 'video_demo_star',
//     '',
//     5.0
//   ),
//   new GameContent(
//     4,
//     'Puppy',
//     [
//       new SyllablesData('PUP', '/pʌp/'),
//       new SyllablesData('PY', '/i/')
//     ],
//     'puppy',
//     // 'video_demo_puppy',
//     '',
//     6.0
//   ),
//   new GameContent(
//     5,
//     'A happy puppy',
//     [
//       new SyllablesData('A', '/ə/'),
//       new SyllablesData('HAPPY', '/ˈhæpi/'),
//       new SyllablesData('PUPPY', '/ˈpʌpi/')
//     ],
//     'puppy',
//     '',
//     7.0
//   ),
//   new GameContent(
//     6,
//     'I see a star',
//     [
//       new SyllablesData('I', '/aɪ/'),
//       new SyllablesData('SEE', '/siː/'),
//       new SyllablesData('A', '/ə/'),
//       new SyllablesData('STAR', '/stɑːr/')
//     ],
//     'star',
//     '',
//     8.0
//   )
// ];

// export const initialCourseData = new CourseData(initialLevels, 0);

// Common phoneme lookup dictionary for sentence words
// export const COMMON_WORD_PHONEMES: Record<string, string> = {
//   i: '/aɪ/',
//   see: '/siː/',
//   a: '/ə/',
//   an: '/æn/',
//   the: '/ðə/',
//   happy: '/ˈhæpi/',
//   puppy: '/ˈpʌpi/',
//   star: '/stɑːr/',
//   apple: '/ˈæpəl/',
//   banana: '/bəˈnænə/',
//   plays: '/pleɪz/',
//   with: '/wɪð/',
//   cat: '/kæt/',
//   dog: '/dɔːɡ/',
//   red: '/rɛd/',
//   yellow: '/ˈjɛloʊ/',
//   big: '/bɪɡ/',
//   small: '/smɔːl/',
//   eat: '/iːt/',
//   good: '/ɡʊd/'
// };

