'use client';

/**
 * Main Application Page
 *
 * Integrates all components:
 * - 3D Canvas with Cube visualization
 * - Controls panel
 * - Solver integration
 * - State management
 */

import React, { useState, useCallback, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Cube3D } from '@/components/Cube3D';
import { Controls } from '@/components/Controls';
import { CubeState } from '@/lib/cube/CubeState';
import { Move } from '@/lib/cube/moves';
import { useSolver } from '@/hooks/useSolver';

export default function Home() {
  // Cube state (source of truth)
  const [cubeState, setCubeState] = useState<CubeState>(() => new CubeState());

  // Current move sequence (for animation)
  const [currentMoves, setCurrentMoves] = useState<Move[]>([]);

  // Completed moves counter (for tracking animation completion)
  const [completedMoves, setCompletedMoves] = useState(0);

  // Solver hook
  const { issolving, solution, progress, stats, solve, cancel, reset: resetSolver } = useSolver();

  // Apply moves to cube state
  const applyMoves = useCallback((moves: Move[]) => {
    // Update visual animation
    setCurrentMoves(prev => [...prev, ...moves]);

    // Update mathematical state
    setCubeState(prev => {
      const newState = prev.clone();
      newState.applyMoves(moves);
      return newState;
    });
  }, []);

  // Handle move completion (called by Cube3D after animation)
  const handleMoveComplete = useCallback((move: Move) => {
    setCompletedMoves(prev => prev + 1);
  }, []);

  // Scramble the cube
  const handleScramble = useCallback(() => {
    const newState = new CubeState();
    const scrambleMoves = newState.scramble(20);

    setCubeState(newState);
    setCurrentMoves(scrambleMoves);
    setCompletedMoves(0);
    resetSolver();
  }, [resetSolver]);

  // Solve the cube
  const handleSolve = useCallback(() => {
    solve(cubeState, 20);
  }, [cubeState, solve]);

  // Reset to solved state
  const handleReset = useCallback(() => {
    setCubeState(new CubeState());
    setCurrentMoves([]);
    setCompletedMoves(0);
    resetSolver();
  }, [resetSolver]);

  return (
    <main className="w-screen h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* 3D Canvas */}
      <Canvas
        camera={{
          position: [5, 5, 5],
          fov: 50,
        }}
        gl={{ antialias: true }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[10, 10, 5]} intensity={0.8} />
        <directionalLight position={[-10, -10, -5]} intensity={0.3} />

        {/* Cube */}
        <Cube3D
          cubeState={cubeState}
          currentMoves={currentMoves}
          onMoveComplete={handleMoveComplete}
          animationSpeed={300}
        />

        {/* Camera Controls */}
        <OrbitControls
          enablePan={false}
          minDistance={4}
          maxDistance={15}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>

      {/* UI Controls */}
      <Controls
        onApplyMoves={applyMoves}
        onScramble={handleScramble}
        onSolve={handleSolve}
        onCancel={cancel}
        onReset={handleReset}
        isSolving={issolving}
        solution={solution}
        progress={progress}
        stats={stats}
        isSolved={cubeState.isSolved()}
      />

      {/* Info Panel */}
      <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm p-4 rounded-lg shadow-lg max-w-sm">
        <div className="text-sm space-y-1">
          <div className="font-bold text-lg mb-2">Algorithm: IDA*</div>
          <div><span className="font-semibold">Heuristic:</span> Pattern Database</div>
          <div><span className="font-semibold">Optimality:</span> Guaranteed shortest path</div>
          <div><span className="font-semibold">Complexity:</span> Time: O(b^d), Space: O(d)</div>
          <div className="pt-2 border-t mt-2">
            <div className="font-semibold">3D Engine:</div>
            <div className="text-xs">Three.js + React Three Fiber</div>
          </div>
        </div>
      </div>
    </main>
  );
}
