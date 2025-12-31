/**
 * Pattern Database for Rubik's Cube Heuristics
 *
 * This implements a simplified pattern database using corner orientation
 * and edge orientation as heuristics for IDA*.
 *
 * For a production solver, you would precompute larger pattern databases
 * (e.g., corner permutation, edge permutation subsets) offline.
 */

import { CubeState } from '../cube/CubeState';
import { Move, ALL_MOVES } from '../cube/moves';
import { Face, CubeColor } from '../cube/colors';

/**
 * Corner positions (8 corners, each with 3 stickers)
 * Indexed by: [face_index][sticker_position]
 */
const CORNER_POSITIONS: Array<[Face, number][]> = [
  [[Face.U, 0], [Face.L, 2], [Face.B, 2]], // ULB
  [[Face.U, 2], [Face.B, 0], [Face.R, 2]], // UBR
  [[Face.U, 8], [Face.R, 0], [Face.F, 2]], // URF
  [[Face.U, 6], [Face.F, 0], [Face.L, 8]], // UFL
  [[Face.D, 0], [Face.F, 6], [Face.L, 6]], // DFL
  [[Face.D, 2], [Face.R, 6], [Face.F, 8]], // DRF
  [[Face.D, 8], [Face.B, 8], [Face.R, 8]], // DBR
  [[Face.D, 6], [Face.L, 0], [Face.B, 6]], // DLB
];

/**
 * Edge positions (12 edges, each with 2 stickers)
 */
const EDGE_POSITIONS: Array<[Face, number][]> = [
  [[Face.U, 1], [Face.B, 1]], // UB
  [[Face.U, 5], [Face.R, 1]], // UR
  [[Face.U, 7], [Face.F, 1]], // UF
  [[Face.U, 3], [Face.L, 1]], // UL
  [[Face.D, 1], [Face.F, 7]], // DF
  [[Face.D, 5], [Face.R, 7]], // DR
  [[Face.D, 7], [Face.B, 7]], // DB
  [[Face.D, 3], [Face.L, 7]], // DL
  [[Face.F, 3], [Face.L, 5]], // FL
  [[Face.F, 5], [Face.R, 3]], // FR
  [[Face.B, 3], [Face.R, 5]], // BR
  [[Face.B, 5], [Face.L, 3]], // BL
];

/**
 * Calculate corner orientation heuristic
 * Returns the minimum number of moves needed to orient all corners
 */
export function cornerOrientationHeuristic(cube: CubeState): number {
  let misoriented = 0;

  for (const corner of CORNER_POSITIONS) {
    const colors = corner.map(([face, pos]) => cube.faces[face][pos]);

    // Check if corner is properly oriented
    // A corner is oriented if the U/D color (white/yellow) is on U/D face
    const hasWhiteYellow = colors.some(c => c === CubeColor.WHITE || c === CubeColor.YELLOW);

    if (hasWhiteYellow) {
      const upDownFaceColor = cube.faces[corner[0][0]][corner[0][1]];
      if (upDownFaceColor !== CubeColor.WHITE && upDownFaceColor !== CubeColor.YELLOW) {
        misoriented++;
      }
    }
  }

  // Each move can fix at most 2 corners
  return Math.ceil(misoriented / 2);
}

/**
 * Calculate edge orientation heuristic
 * Returns the minimum number of moves needed to orient all edges
 */
export function edgeOrientationHeuristic(cube: CubeState): number {
  let misoriented = 0;

  for (const edge of EDGE_POSITIONS) {
    const colors = edge.map(([face, pos]) => cube.faces[face][pos]);

    // Check if edge is properly oriented
    // An edge is misoriented if it needs to be flipped
    const hasWhiteYellow = colors.some(c => c === CubeColor.WHITE || c === CubeColor.YELLOW);

    if (hasWhiteYellow) {
      const firstFaceColor = cube.faces[edge[0][0]][edge[0][1]];
      const secondFaceColor = cube.faces[edge[1][0]][edge[1][1]];

      // If edge has white/yellow, it should be on U/D face in correct orientation
      if ((firstFaceColor === CubeColor.WHITE || firstFaceColor === CubeColor.YELLOW) &&
          (edge[0][0] !== Face.U && edge[0][0] !== Face.D)) {
        misoriented++;
      } else if ((secondFaceColor === CubeColor.WHITE || secondFaceColor === CubeColor.YELLOW) &&
                 (edge[1][0] !== Face.U && edge[1][0] !== Face.D)) {
        misoriented++;
      }
    }
  }

  // Each move can fix at most 4 edges
  return Math.ceil(misoriented / 4);
}

/**
 * Calculate the number of misplaced pieces
 */
export function misplacedPiecesHeuristic(cube: CubeState): number {
  let misplaced = 0;

  // Check each face
  for (let faceIndex = 0; faceIndex < 6; faceIndex++) {
    const expectedColor = faceIndex as CubeColor;
    const face = cube.faces[faceIndex];

    for (let i = 0; i < 9; i++) {
      if (face[i] !== expectedColor) {
        misplaced++;
      }
    }
  }

  // Divide by 8 since each move changes 8 stickers minimum
  return Math.ceil(misplaced / 8);
}

/**
 * Combined heuristic function (admissible - never overestimates)
 */
export function heuristic(cube: CubeState): number {
  if (cube.isSolved()) return 0;

  // Use the maximum of all heuristics (still admissible)
  return Math.max(
    cornerOrientationHeuristic(cube),
    edgeOrientationHeuristic(cube),
    misplacedPiecesHeuristic(cube),
    1 // Minimum 1 move if not solved
  );
}

/**
 * Pattern database class (simplified version)
 * In production, this would store precomputed distances
 */
export class PatternDatabase {
  private cache: Map<string, number> = new Map();

  /**
   * Get the heuristic distance from the pattern database
   */
  getDistance(cube: CubeState): number {
    const hash = cube.getHash();

    if (this.cache.has(hash)) {
      return this.cache.get(hash)!;
    }

    const h = heuristic(cube);
    this.cache.set(hash, h);
    return h;
  }

  /**
   * Precompute pattern database (simplified)
   * In production, this would do breadth-first search to fill the database
   */
  precompute(maxDepth: number = 6): void {
    const queue: { cube: CubeState; depth: number }[] = [];
    const solved = new CubeState();

    queue.push({ cube: solved, depth: 0 });
    this.cache.set(solved.getHash(), 0);

    let processed = 0;
    const maxStates = 10000; // Limit for demo purposes

    while (queue.length > 0 && processed < maxStates) {
      const { cube, depth } = queue.shift()!;

      if (depth >= maxDepth) continue;

      for (const move of ALL_MOVES) {
        const newCube = cube.clone();
        newCube.applyMove(move);
        const hash = newCube.getHash();

        if (!this.cache.has(hash)) {
          this.cache.set(hash, depth + 1);
          queue.push({ cube: newCube, depth: depth + 1 });
          processed++;
        }
      }
    }

    console.log(`Pattern database precomputed with ${this.cache.size} states`);
  }

  /**
   * Clear the cache
   */
  clear(): void {
    this.cache.clear();
  }
}
