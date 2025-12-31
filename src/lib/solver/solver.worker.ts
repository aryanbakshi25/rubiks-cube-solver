/**
 * Web Worker for Rubik's Cube Solver
 *
 * This worker runs the IDA* algorithm in a separate thread to prevent
 * blocking the main thread and maintaining smooth 3D animations.
 */

import { CubeState, FaceState } from '../cube/CubeState';
import { Move } from '../cube/moves';
import { IDAStar, SolverProgress } from './ida-star';
import { PatternDatabase } from './pattern-db';

interface SolveMessage {
  type: 'SOLVE';
  faces: [FaceState, FaceState, FaceState, FaceState, FaceState, FaceState];
  maxDepth?: number;
}

interface PrecomputeMessage {
  type: 'PRECOMPUTE';
  depth: number;
}

type WorkerMessage = SolveMessage | PrecomputeMessage;

interface SolutionResponse {
  type: 'SOLUTION';
  solution: Move[];
  nodesExplored: number;
  timeMs: number;
  iterations: number;
}

interface ProgressResponse {
  type: 'PROGRESS';
  progress: SolverProgress;
}

interface ErrorResponse {
  type: 'ERROR';
  error: string;
}

interface PrecomputeCompleteResponse {
  type: 'PRECOMPUTE_COMPLETE';
  statesComputed: number;
}

type WorkerResponse = SolutionResponse | ProgressResponse | ErrorResponse | PrecomputeCompleteResponse;

// Initialize pattern database
const patternDB = new PatternDatabase();
const solver = new IDAStar(patternDB);

// Handle messages from main thread
self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const message = event.data;

  try {
    switch (message.type) {
      case 'SOLVE':
        handleSolve(message);
        break;

      case 'PRECOMPUTE':
        handlePrecompute(message);
        break;

      default:
        postError('Unknown message type');
    }
  } catch (error) {
    postError(error instanceof Error ? error.message : 'Unknown error');
  }
};

function handleSolve(message: SolveMessage): void {
  const cube = new CubeState(message.faces);

  if (message.maxDepth) {
    solver.setMaxDepth(message.maxDepth);
  }

  // Solve with progress callback
  const result = solver.solve(cube, (progress) => {
    postProgress(progress);
  });

  // Send solution back to main thread
  const response: SolutionResponse = {
    type: 'SOLUTION',
    solution: result.solution,
    nodesExplored: result.nodesExplored,
    timeMs: result.timeMs,
    iterations: result.iterations,
  };

  self.postMessage(response);
}

function handlePrecompute(message: PrecomputeMessage): void {
  patternDB.clear();
  patternDB.precompute(message.depth);

  const response: PrecomputeCompleteResponse = {
    type: 'PRECOMPUTE_COMPLETE',
    statesComputed: patternDB['cache'].size,
  };

  self.postMessage(response);
}

function postProgress(progress: SolverProgress): void {
  const response: ProgressResponse = {
    type: 'PROGRESS',
    progress,
  };
  self.postMessage(response);
}

function postError(error: string): void {
  const response: ErrorResponse = {
    type: 'ERROR',
    error,
  };
  self.postMessage(response);
}

// Export empty object for TypeScript
export {};
