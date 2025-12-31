'use client';

/**
 * useSolver Hook
 *
 * Manages the Web Worker for running the IDA* solver in the background.
 * Provides a clean interface for solving cube states without blocking the UI.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { CubeState } from '@/lib/cube/CubeState';
import { Move } from '@/lib/cube/moves';

interface SolverState {
  issolving: boolean;
  solution: Move[] | null;
  progress: {
    iteration: number;
    depthLimit: number;
    nodesExplored: number;
    timeMs: number;
  } | null;
  error: string | null;
  stats: {
    nodesExplored: number;
    timeMs: number;
    iterations: number;
  } | null;
}

export function useSolver() {
  const [state, setState] = useState<SolverState>({
    issolving: false,
    solution: null,
    progress: null,
    error: null,
    stats: null,
  });

  const workerRef = useRef<Worker | null>(null);
  const workerUrlRef = useRef<string | null>(null);

  // Initialize Web Worker
  useEffect(() => {
    // Create worker using inline code (alternative to worker-loader)
    const workerCode = `
      ${CubeStateWorkerCode}
      ${SolverWorkerCode}
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    workerUrlRef.current = workerUrl;
    workerRef.current = new Worker(workerUrl);

    workerRef.current.onmessage = (event) => {
      const message = event.data;

      switch (message.type) {
        case 'SOLUTION':
          setState(prev => ({
            ...prev,
            issolving: false,
            solution: message.solution,
            stats: {
              nodesExplored: message.nodesExplored,
              timeMs: message.timeMs,
              iterations: message.iterations,
            },
          }));
          break;

        case 'PROGRESS':
          setState(prev => ({
            ...prev,
            progress: message.progress,
          }));
          break;

        case 'ERROR':
          setState(prev => ({
            ...prev,
            issolving: false,
            error: message.error,
          }));
          break;

        case 'PRECOMPUTE_COMPLETE':
          console.log('Pattern database precomputed:', message.statesComputed, 'states');
          break;
      }
    };

    // Cleanup
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        URL.revokeObjectURL(workerUrl);
      }
    };
  }, []);

  /**
   * Solve a cube state
   */
  const solve = useCallback((cubeState: CubeState, maxDepth: number = 20) => {
    if (!workerRef.current) {
      setState(prev => ({ ...prev, error: 'Worker not initialized' }));
      return;
    }

    setState({
      issolving: true,
      solution: null,
      progress: null,
      error: null,
      stats: null,
    });

    workerRef.current.postMessage({
      type: 'SOLVE',
      faces: cubeState.faces,
      maxDepth,
    });
  }, []);

  /**
   * Precompute pattern database
   */
  const precomputePatternDB = useCallback((depth: number = 6) => {
    if (!workerRef.current) return;

    workerRef.current.postMessage({
      type: 'PRECOMPUTE',
      depth,
    });
  }, []);

  /**
   * Cancel current solve
   */
  const cancel = useCallback(() => {
    if (workerRef.current && state.issolving) {
      // Terminate current worker
      workerRef.current.terminate();

      // Create new worker from same URL
      if (workerUrlRef.current) {
        workerRef.current = new Worker(workerUrlRef.current);

        workerRef.current.onmessage = (event) => {
          const message = event.data;

          switch (message.type) {
            case 'SOLUTION':
              setState(prev => ({
                ...prev,
                issolving: false,
                solution: message.solution,
                stats: {
                  nodesExplored: message.nodesExplored,
                  timeMs: message.timeMs,
                  iterations: message.iterations,
                },
              }));
              break;

            case 'PROGRESS':
              setState(prev => ({
                ...prev,
                progress: message.progress,
              }));
              break;

            case 'ERROR':
              setState(prev => ({
                ...prev,
                issolving: false,
                error: message.error,
              }));
              break;

            case 'PRECOMPUTE_COMPLETE':
              console.log('Pattern database precomputed:', message.statesComputed, 'states');
              break;
          }
        };
      }

      setState({
        issolving: false,
        solution: null,
        progress: null,
        error: 'Solve cancelled',
        stats: null,
      });
    }
  }, [state.issolving]);

  /**
   * Reset solver state
   */
  const reset = useCallback(() => {
    setState({
      issolving: false,
      solution: null,
      progress: null,
      error: null,
      stats: null,
    });
  }, []);

  return {
    ...state,
    solve,
    cancel,
    precomputePatternDB,
    reset,
  };
}

// Inline worker code (to avoid webpack loader issues)
const CubeStateWorkerCode = `
// Minimal CubeState implementation for worker
class CubeState {
  constructor(faces) {
    if (faces) {
      this.faces = faces;
    } else {
      this.faces = [
        [0,0,0,0,0,0,0,0,0],
        [1,1,1,1,1,1,1,1,1],
        [2,2,2,2,2,2,2,2,2],
        [3,3,3,3,3,3,3,3,3],
        [4,4,4,4,4,4,4,4,4],
        [5,5,5,5,5,5,5,5,5],
      ];
    }
  }

  clone() {
    return new CubeState(this.faces.map(f => [...f]));
  }

  isSolved() {
    return this.faces.every((face, i) => face.every(c => c === i));
  }

  getHash() {
    return this.faces.map(f => f.join(',')).join('|');
  }

  applyMove(move) {
    const face = move[0];
    const modifier = move.slice(1);
    const times = modifier === '2' ? 2 : modifier === "'" ? 3 : 1;
    for (let i = 0; i < times; i++) {
      this['move' + face]();
    }
  }

  rotateFaceCW(fi) {
    const f = this.faces[fi];
    [f[0], f[2], f[8], f[6]] = [f[6], f[0], f[2], f[8]];
    [f[1], f[5], f[7], f[3]] = [f[3], f[1], f[5], f[7]];
  }

  moveU() {
    this.rotateFaceCW(0);
    const t = [this.faces[2][0], this.faces[2][1], this.faces[2][2]];
    [this.faces[2][0], this.faces[2][1], this.faces[2][2]] = [this.faces[4][0], this.faces[4][1], this.faces[4][2]];
    [this.faces[4][0], this.faces[4][1], this.faces[4][2]] = [this.faces[3][0], this.faces[3][1], this.faces[3][2]];
    [this.faces[3][0], this.faces[3][1], this.faces[3][2]] = [this.faces[5][0], this.faces[5][1], this.faces[5][2]];
    [this.faces[5][0], this.faces[5][1], this.faces[5][2]] = t;
  }

  moveD() {
    this.rotateFaceCW(1);
    const t = [this.faces[2][6], this.faces[2][7], this.faces[2][8]];
    [this.faces[2][6], this.faces[2][7], this.faces[2][8]] = [this.faces[5][6], this.faces[5][7], this.faces[5][8]];
    [this.faces[5][6], this.faces[5][7], this.faces[5][8]] = [this.faces[3][6], this.faces[3][7], this.faces[3][8]];
    [this.faces[3][6], this.faces[3][7], this.faces[3][8]] = [this.faces[4][6], this.faces[4][7], this.faces[4][8]];
    [this.faces[4][6], this.faces[4][7], this.faces[4][8]] = t;
  }

  moveF() {
    this.rotateFaceCW(2);
    const t = [this.faces[0][6], this.faces[0][7], this.faces[0][8]];
    [this.faces[0][6], this.faces[0][7], this.faces[0][8]] = [this.faces[5][8], this.faces[5][5], this.faces[5][2]];
    [this.faces[5][2], this.faces[5][5], this.faces[5][8]] = [this.faces[1][0], this.faces[1][1], this.faces[1][2]];
    [this.faces[1][0], this.faces[1][1], this.faces[1][2]] = [this.faces[4][6], this.faces[4][3], this.faces[4][0]];
    [this.faces[4][0], this.faces[4][3], this.faces[4][6]] = t;
  }

  moveB() {
    this.rotateFaceCW(3);
    const t = [this.faces[0][0], this.faces[0][1], this.faces[0][2]];
    [this.faces[0][0], this.faces[0][1], this.faces[0][2]] = [this.faces[4][2], this.faces[4][5], this.faces[4][8]];
    [this.faces[4][2], this.faces[4][5], this.faces[4][8]] = [this.faces[1][8], this.faces[1][7], this.faces[1][6]];
    [this.faces[1][6], this.faces[1][7], this.faces[1][8]] = [this.faces[5][0], this.faces[5][3], this.faces[5][6]];
    [this.faces[5][0], this.faces[5][3], this.faces[5][6]] = [t[2], t[1], t[0]];
  }

  moveR() {
    this.rotateFaceCW(4);
    const t = [this.faces[2][2], this.faces[2][5], this.faces[2][8]];
    [this.faces[2][2], this.faces[2][5], this.faces[2][8]] = [this.faces[1][2], this.faces[1][5], this.faces[1][8]];
    [this.faces[1][2], this.faces[1][5], this.faces[1][8]] = [this.faces[3][6], this.faces[3][3], this.faces[3][0]];
    [this.faces[3][0], this.faces[3][3], this.faces[3][6]] = [this.faces[0][8], this.faces[0][5], this.faces[0][2]];
    [this.faces[0][2], this.faces[0][5], this.faces[0][8]] = t;
  }

  moveL() {
    this.rotateFaceCW(5);
    const t = [this.faces[2][0], this.faces[2][3], this.faces[2][6]];
    [this.faces[2][0], this.faces[2][3], this.faces[2][6]] = [this.faces[0][0], this.faces[0][3], this.faces[0][6]];
    [this.faces[0][0], this.faces[0][3], this.faces[0][6]] = [this.faces[3][8], this.faces[3][5], this.faces[3][2]];
    [this.faces[3][2], this.faces[3][5], this.faces[3][8]] = [this.faces[1][6], this.faces[1][3], this.faces[1][0]];
    [this.faces[1][0], this.faces[1][3], this.faces[1][6]] = t;
  }
}
`;

const SolverWorkerCode = `
// Improved heuristic with corner and edge orientation
function cornerOrientationHeuristic(cube) {
  // Corner positions: each corner has 3 stickers
  const corners = [
    [[0,0],[5,2],[3,2]], [[0,2],[3,0],[4,2]], [[0,8],[4,0],[2,2]], [[0,6],[2,0],[5,8]],
    [[1,0],[2,6],[5,6]], [[1,2],[4,6],[2,8]], [[1,8],[3,8],[4,8]], [[1,6],[5,0],[3,6]]
  ];

  let misoriented = 0;
  for (const corner of corners) {
    const colors = corner.map(([f,p]) => cube.faces[f][p]);
    // Check if U/D color (0 or 1) is on U/D face
    const hasUD = colors.some(c => c === 0 || c === 1);
    if (hasUD) {
      const [f0] = corner[0];
      const c0 = cube.faces[f0][corner[0][1]];
      if ((f0 === 0 || f0 === 1) && (c0 !== 0 && c0 !== 1)) misoriented++;
    }
  }
  return Math.ceil(misoriented / 2);
}

function edgeOrientationHeuristic(cube) {
  // Edge positions: each edge has 2 stickers
  const edges = [
    [[0,1],[3,1]], [[0,5],[4,1]], [[0,7],[2,1]], [[0,3],[5,1]],
    [[1,1],[2,7]], [[1,5],[4,7]], [[1,7],[3,7]], [[1,3],[5,7]],
    [[2,3],[5,5]], [[2,5],[4,3]], [[3,3],[4,5]], [[3,5],[5,3]]
  ];

  let misoriented = 0;
  for (const edge of edges) {
    const colors = edge.map(([f,p]) => cube.faces[f][p]);
    const hasUD = colors.some(c => c === 0 || c === 1);
    if (hasUD) {
      const [f0] = edge[0];
      const c0 = cube.faces[f0][edge[0][1]];
      if ((f0 !== 0 && f0 !== 1) && (c0 === 0 || c0 === 1)) misoriented++;
    }
  }
  return Math.ceil(misoriented / 4);
}

function heuristic(cube) {
  if (cube.isSolved()) return 0;

  let misplaced = 0;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 9; j++) {
      if (cube.faces[i][j] !== i) misplaced++;
    }
  }

  const h1 = cornerOrientationHeuristic(cube);
  const h2 = edgeOrientationHeuristic(cube);
  const h3 = Math.ceil(misplaced / 8);

  return Math.max(h1, h2, h3, 1);
}

const ALL_MOVES = ['U','U\\'','U2','D','D\\'','D2','F','F\\'','F2','B','B\\'','B2','R','R\\'','R2','L','L\\'','L2'];

function inverseMove(move) {
  if (move.endsWith("'")) return move.slice(0, -1);
  if (move.endsWith('2')) return move;
  return move + "'";
}

// Better move pruning
function shouldPrune(lastMove, move) {
  if (!lastMove) return false;

  const lastFace = lastMove[0];
  const currFace = move[0];

  // Don't repeat same face
  if (lastFace === currFace) return true;

  // Opposite faces: enforce canonical ordering (U before D, R before L, F before B)
  const opposites = { 'U':'D', 'D':'U', 'R':'L', 'L':'R', 'F':'B', 'B':'F' };
  if (opposites[lastFace] === currFace && lastFace > currFace) return true;

  return false;
}

function search(cube, g, bound, path, stats, progress, startTime) {
  stats.nodesExplored++;

  const h = heuristic(cube);
  const f = g + h;

  if (f > bound) return f;
  if (h === 0 && cube.isSolved()) return 'FOUND';

  let min = Infinity;
  const lastMove = path.length > 0 ? path[path.length - 1] : null;

  for (const move of ALL_MOVES) {
    if (shouldPrune(lastMove, move)) continue;

    cube.applyMove(move);
    path.push(move);

    const result = search(cube, g + 1, bound, path, stats, progress, startTime);

    if (result === 'FOUND') return 'FOUND';
    if (result < min) min = result;

    path.pop();
    cube.applyMove(inverseMove(move));
  }

  return min;
}

function solve(cube, maxDepth, progressCallback) {
  const stats = { nodesExplored: 0 };
  const startTime = Date.now();
  let bound = heuristic(cube);
  const path = [];
  let iterations = 0;

  while (bound <= maxDepth) {
    iterations++;

    if (progressCallback) {
      progressCallback({
        iteration: iterations,
        depthLimit: bound,
        nodesExplored: stats.nodesExplored,
        timeMs: Date.now() - startTime
      });
    }

    const result = search(cube, 0, bound, path, stats, null, startTime);

    if (result === 'FOUND') {
      return {
        solution: path,
        nodesExplored: stats.nodesExplored,
        timeMs: Date.now() - startTime,
        iterations
      };
    }

    if (result === Infinity) break;
    bound = result;
  }

  return {
    solution: [],
    nodesExplored: stats.nodesExplored,
    timeMs: Date.now() - startTime,
    iterations
  };
}

self.onmessage = (event) => {
  const message = event.data;

  if (message.type === 'SOLVE') {
    const cube = new CubeState(message.faces);
    const result = solve(cube, message.maxDepth || 20, (progress) => {
      self.postMessage({ type: 'PROGRESS', progress });
    });

    self.postMessage({
      type: 'SOLUTION',
      solution: result.solution,
      nodesExplored: result.nodesExplored,
      timeMs: result.timeMs,
      iterations: result.iterations
    });
  } else if (message.type === 'PRECOMPUTE') {
    self.postMessage({ type: 'PRECOMPUTE_COMPLETE', statesComputed: 0 });
  }
};
`;
