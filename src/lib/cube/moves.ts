/**
 * Rubik's Cube Move Definitions and Transformations
 * Implements the mathematical representation of cube moves
 */

import { Face } from './colors';

/**
 * Move notation:
 * U, D, F, B, R, L = clockwise 90° turn
 * U', D', F', B', R', L' = counter-clockwise 90° turn
 * U2, D2, F2, B2, R2, L2 = 180° turn
 */
export type Move =
  | 'U' | 'U\'' | 'U2'
  | 'D' | 'D\'' | 'D2'
  | 'F' | 'F\'' | 'F2'
  | 'B' | 'B\'' | 'B2'
  | 'R' | 'R\'' | 'R2'
  | 'L' | 'L\'' | 'L2';

export const ALL_MOVES: Move[] = [
  'U', 'U\'', 'U2',
  'D', 'D\'', 'D2',
  'F', 'F\'', 'F2',
  'B', 'B\'', 'B2',
  'R', 'R\'', 'R2',
  'L', 'L\'', 'L2',
];

// Parse move string to array of moves
export function parseMoveString(moveString: string): Move[] {
  return moveString
    .trim()
    .split(/\s+/)
    .filter(m => m.length > 0) as Move[];
}

// Convert move array to string
export function moveArrayToString(moves: Move[]): string {
  return moves.join(' ');
}

/**
 * Get the inverse of a move
 */
export function inverseMove(move: Move): Move {
  if (move.endsWith('\'')) {
    return move.slice(0, -1) as Move;
  } else if (move.endsWith('2')) {
    return move;
  } else {
    return (move + '\'') as Move;
  }
}

/**
 * Get the opposite face
 */
export function oppositeFace(face: Face): Face {
  const opposites = {
    [Face.U]: Face.D,
    [Face.D]: Face.U,
    [Face.F]: Face.B,
    [Face.B]: Face.F,
    [Face.R]: Face.L,
    [Face.L]: Face.R,
  };
  return opposites[face];
}

/**
 * Move pruning: Check if two consecutive moves can be optimized
 * Returns true if the second move should be pruned
 */
export function shouldPruneMoves(move1: Move, move2: Move): boolean {
  const face1 = move1[0];
  const face2 = move2[0];

  // Same face moves should be combined
  if (face1 === face2) return true;

  // Opposite faces should be ordered (canonical form)
  // e.g., always do R before L, U before D, F before B
  const opposites: Record<string, string> = {
    'U': 'D', 'D': 'U',
    'R': 'L', 'L': 'R',
    'F': 'B', 'B': 'F',
  };

  if (opposites[face1] === face2) {
    // Enforce canonical ordering
    return face1 > face2;
  }

  return false;
}
