/**
 * IDA* (Iterative Deepening A*) Algorithm for Rubik's Cube
 *
 * IDA* is a memory-efficient variant of A* that uses iterative deepening.
 * It's ideal for the Rubik's Cube because:
 * 1. The state space is enormous (43 quintillion states)
 * 2. We need optimal (shortest) solutions
 * 3. Memory is limited
 *
 * Algorithm:
 * 1. Start with depth limit = heuristic(initial_state)
 * 2. Do depth-first search up to that limit
 * 3. If no solution found, increase limit to the minimum f-value that exceeded it
 * 4. Repeat until solution found
 */

import { CubeState } from '../cube/CubeState';
import { Move, ALL_MOVES, shouldPruneMoves } from '../cube/moves';
import { PatternDatabase } from './pattern-db';

export interface SolverResult {
  solution: Move[];
  nodesExplored: number;
  timeMs: number;
  iterations: number;
}

export interface SolverProgress {
  iteration: number;
  depthLimit: number;
  nodesExplored: number;
  timeMs: number;
}

export type ProgressCallback = (progress: SolverProgress) => void;

export class IDAStar {
  private patternDB: PatternDatabase;
  private nodesExplored: number = 0;
  private startTime: number = 0;
  private maxDepth: number = 20; // Maximum solution depth
  private progressCallback?: ProgressCallback;

  constructor(patternDB?: PatternDatabase) {
    this.patternDB = patternDB || new PatternDatabase();
  }

  /**
   * Solve the cube using IDA*
   */
  solve(cube: CubeState, progressCallback?: ProgressCallback): SolverResult {
    this.progressCallback = progressCallback;
    this.startTime = Date.now();
    this.nodesExplored = 0;

    if (cube.isSolved()) {
      return {
        solution: [],
        nodesExplored: 0,
        timeMs: 0,
        iterations: 0,
      };
    }

    let bound = this.patternDB.getDistance(cube);
    const path: Move[] = [];
    let iterations = 0;

    while (bound <= this.maxDepth) {
      iterations++;

      if (this.progressCallback) {
        this.progressCallback({
          iteration: iterations,
          depthLimit: bound,
          nodesExplored: this.nodesExplored,
          timeMs: Date.now() - this.startTime,
        });
      }

      const result = this.search(cube, 0, bound, path);

      if (result === 'FOUND') {
        return {
          solution: path,
          nodesExplored: this.nodesExplored,
          timeMs: Date.now() - this.startTime,
          iterations,
        };
      }

      if (result === Infinity) {
        // No solution exists
        break;
      }

      bound = result;
    }

    // No solution found within max depth
    return {
      solution: [],
      nodesExplored: this.nodesExplored,
      timeMs: Date.now() - this.startTime,
      iterations,
    };
  }

  /**
   * Recursive depth-first search with f-value pruning
   *
   * @param cube Current cube state
   * @param g Cost from start (depth)
   * @param bound Current depth limit
   * @param path Current move sequence
   * @returns 'FOUND' if solution found, otherwise minimum f-value that exceeded bound
   */
  private search(
    cube: CubeState,
    g: number,
    bound: number,
    path: Move[]
  ): 'FOUND' | number {
    this.nodesExplored++;

    const h = this.patternDB.getDistance(cube);
    const f = g + h;

    if (f > bound) {
      return f;
    }

    if (h === 0 && cube.isSolved()) {
      return 'FOUND';
    }

    let min = Infinity;

    // Try all possible moves
    for (const move of ALL_MOVES) {
      // Pruning: don't undo the last move or make redundant moves
      if (path.length > 0) {
        const lastMove = path[path.length - 1];
        if (shouldPruneMoves(lastMove, move)) {
          continue;
        }
      }

      // Apply move
      cube.applyMove(move);
      path.push(move);

      const result = this.search(cube, g + 1, bound, path);

      if (result === 'FOUND') {
        return 'FOUND';
      }

      if (result < min) {
        min = result;
      }

      // Undo move
      path.pop();
      cube.applyMove(this.inverseMove(move));
    }

    return min;
  }

  /**
   * Get the inverse of a move
   */
  private inverseMove(move: Move): Move {
    if (move.endsWith('\'')) {
      return move.slice(0, -1) as Move;
    } else if (move.endsWith('2')) {
      return move;
    } else {
      return (move + '\'') as Move;
    }
  }

  /**
   * Set maximum search depth
   */
  setMaxDepth(depth: number): void {
    this.maxDepth = depth;
  }

  /**
   * Get the pattern database
   */
  getPatternDB(): PatternDatabase {
    return this.patternDB;
  }
}
