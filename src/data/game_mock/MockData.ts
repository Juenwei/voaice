/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ChildUser, MascotData } from '../../types/GameModels';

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
