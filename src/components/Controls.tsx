'use client';

/**
 * Controls Component: UI for interacting with the Rubik's Cube
 *
 * Features:
 * - Manual move input (text field)
 * - Scramble button
 * - Solve button
 * - Reset button
 * - Solution display
 * - Progress indicator
 */

import React, { useState } from 'react';
import { Move, parseMoveString } from '@/lib/cube/moves';

interface ControlsProps {
  onApplyMoves: (moves: Move[]) => void;
  onScramble: () => void;
  onSolve: () => void;
  onCancel: () => void;
  onReset: () => void;
  isSolving: boolean;
  solution: Move[] | null;
  progress: {
    iteration: number;
    depthLimit: number;
    nodesExplored: number;
    timeMs: number;
  } | null;
  stats: {
    nodesExplored: number;
    timeMs: number;
    iterations: number;
  } | null;
  isSolved: boolean;
}

export function Controls({
  onApplyMoves,
  onScramble,
  onSolve,
  onCancel,
  onReset,
  isSolving,
  solution,
  progress,
  stats,
  isSolved,
}: ControlsProps) {
  const [moveInput, setMoveInput] = useState('');

  const handleApplyMoves = () => {
    try {
      const moves = parseMoveString(moveInput);
      if (moves.length > 0) {
        onApplyMoves(moves);
        setMoveInput('');
      }
    } catch (error) {
      alert('Invalid move notation');
    }
  };

  const handleApplySolution = () => {
    if (solution && solution.length > 0) {
      onApplyMoves(solution);
    }
  };

  return (
    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-6 rounded-lg shadow-lg max-w-md">
      <h2 className="text-2xl font-bold mb-4">Rubik's Cube Solver</h2>

      {/* Status */}
      <div className="mb-4 p-3 bg-gray-100 rounded">
        <div className="font-semibold">
          Status: {isSolved ? '✅ Solved!' : '🔄 Scrambled'}
        </div>
      </div>

      {/* Manual Move Input */}
      <div className="mb-4">
        <label className="block text-sm font-medium mb-2">Manual Moves</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={moveInput}
            onChange={(e) => setMoveInput(e.target.value)}
            placeholder="e.g., R U R' U'"
            className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleApplyMoves()}
          />
          <button
            onClick={handleApplyMoves}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
          >
            Apply
          </button>
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Notation: U D F B R L (add ' for counter-clockwise, 2 for 180°)
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={onScramble}
          disabled={isSolving}
          className="px-4 py-2 bg-orange-500 text-white rounded hover:bg-orange-600 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          🎲 Scramble
        </button>
        <button
          onClick={onSolve}
          disabled={isSolving || isSolved}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isSolving ? '⏳ Solving...' : '🔍 Solve'}
        </button>
        {isSolving && (
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition col-span-2"
          >
            ✕ Cancel Solve
          </button>
        )}
        <button
          onClick={onReset}
          disabled={isSolving}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition col-span-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          ↺ Reset
        </button>
      </div>

      {/* Solving Progress */}
      {isSolving && progress && (
        <div className="mb-4 p-3 bg-blue-50 rounded border border-blue-200">
          <div className="text-sm font-semibold mb-2">Solving Progress:</div>
          <div className="text-xs space-y-1">
            <div>Iteration: {progress.iteration}</div>
            <div>Depth Limit: {progress.depthLimit}</div>
            <div>Nodes Explored: {progress.nodesExplored.toLocaleString()}</div>
            <div>Time: {(progress.timeMs / 1000).toFixed(2)}s</div>
          </div>
        </div>
      )}

      {/* Solution Display */}
      {solution && solution.length > 0 && (
        <div className="mb-4 p-3 bg-green-50 rounded border border-green-200">
          <div className="text-sm font-semibold mb-2">
            Solution Found! ({solution.length} moves)
          </div>
          <div className="text-sm bg-white p-2 rounded font-mono mb-2 max-h-20 overflow-y-auto">
            {solution.join(' ')}
          </div>
          {stats && (
            <div className="text-xs text-gray-600 space-y-1 mb-2">
              <div>Nodes: {stats.nodesExplored.toLocaleString()}</div>
              <div>Time: {(stats.timeMs / 1000).toFixed(2)}s</div>
              <div>Iterations: {stats.iterations}</div>
            </div>
          )}
          <button
            onClick={handleApplySolution}
            className="w-full px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition text-sm"
          >
            ▶ Apply Solution
          </button>
        </div>
      )}

      {/* Instructions */}
      <div className="text-xs text-gray-600 space-y-1">
        <div className="font-semibold">Instructions:</div>
        <div>• Drag to rotate camera</div>
        <div>• Scroll to zoom</div>
        <div>• Click Scramble to randomize</div>
        <div>• Click Solve for optimal solution (IDA*)</div>
      </div>
    </div>
  );
}
