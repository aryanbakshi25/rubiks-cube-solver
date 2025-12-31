'use client';

/**
 * Cube3D Component: Main 3D Rubik's Cube visualization
 *
 * Architecture:
 * 1. Renders 27 individual cubies in a 3x3x3 grid
 * 2. Groups cubies during face rotations
 * 3. Applies smooth animations with easing
 * 4. Maintains sync with mathematical cube state
 *
 * Animation Process:
 * 1. Create a THREE.Group for the rotating face
 * 2. Parent relevant cubies to this group
 * 3. Rotate the group
 * 4. When complete, re-parent cubies back to world with new positions
 */

import React, { useRef, useMemo, useEffect } from 'react';
import { Group, Euler } from 'three';
import { useFrame } from '@react-three/fiber';
import { Cubie } from './Cubie';
import { CubeState } from '@/lib/cube/CubeState';
import { Move } from '@/lib/cube/moves';
import {
  getAllCubiePositions,
  CubiePosition,
  getCurrentRotationAngle,
  positionKey,
  rotatePosition,
} from '@/lib/three/rotation';
import { getStickerColors } from '@/lib/three/state-sync';
import { useCubeAnimation } from '@/hooks/useCubeAnimation';

interface Cube3DProps {
  cubeState: CubeState;
  onMoveComplete?: (move: Move) => void;
  animationSpeed?: number;
  currentMoves?: Move[];
}

export function Cube3D({
  cubeState,
  onMoveComplete,
  animationSpeed = 300,
  currentMoves = [],
}: Cube3DProps) {
  const groupRef = useRef<Group>(null);
  const rotatingGroupRef = useRef<Group>(null);
  const cubieRefs = useRef<Map<string, Group>>(new Map());

  const { currentAnimation, queueMoves } = useCubeAnimation(animationSpeed);

  const previousMovesRef = useRef<Move[]>([]);

  // Update animation queue when currentMoves changes
  useEffect(() => {
    const newMoves = currentMoves.slice(previousMovesRef.current.length);
    if (newMoves.length > 0) {
      queueMoves(newMoves);
    }
    previousMovesRef.current = currentMoves;
  }, [currentMoves, queueMoves]);

  // All 27 cubie positions
  const cubiePositions = useMemo(() => getAllCubiePositions(), []);

  // Track logical positions (updated after each move)
  const logicalPositions = useRef<Map<string, CubiePosition>>(
    new Map(cubiePositions.map(pos => [positionKey(pos), pos]))
  );

  // Render cubies with current sticker colors from cubeState
  const cubies = useMemo(() => {
    return cubiePositions.map(pos => {
      const key = positionKey(pos);
      const stickers = getStickerColors(cubeState, pos);

      return (
        <group
          key={key}
          ref={(ref) => {
            if (ref) cubieRefs.current.set(key, ref);
          }}
        >
          <Cubie position={pos} stickers={stickers} />
        </group>
      );
    });
  }, [cubeState, cubiePositions]);

  // Handle animation frame
  useFrame(() => {
    if (!currentAnimation || !rotatingGroupRef.current) return;

    const { spec, progress, move } = currentAnimation;

    // Calculate current rotation angle
    const currentAngle = getCurrentRotationAngle(currentAnimation);

    // Set rotation on the group
    const rotation = new Euler();
    if (spec.axis === 'x') {
      rotation.x = currentAngle;
    } else if (spec.axis === 'y') {
      rotation.y = currentAngle;
    } else {
      rotation.z = currentAngle;
    }
    rotatingGroupRef.current.rotation.copy(rotation);

    // When animation completes
    if (progress >= 1) {
      // Re-parent cubies and update logical positions
      const newLogicalPositions = new Map<string, CubiePosition>();

      cubieRefs.current.forEach((cubieGroup, key) => {
        const logicalPos = logicalPositions.current.get(key)!;

        if (spec.filter(logicalPos)) {
          // This cubie was rotated
          const newPos = rotatePosition(logicalPos, spec.axis, spec.angle);
          newLogicalPositions.set(key, newPos);

          // Re-parent to main group
          if (groupRef.current && cubieGroup.parent !== groupRef.current) {
            // Update world position
            cubieGroup.position.set(newPos.x, newPos.y, newPos.z);
            groupRef.current.add(cubieGroup);
          }
        } else {
          newLogicalPositions.set(key, logicalPos);
        }
      });

      logicalPositions.current = newLogicalPositions;

      // Reset rotating group
      if (rotatingGroupRef.current) {
        rotatingGroupRef.current.rotation.set(0, 0, 0);
      }

      // Notify parent
      if (onMoveComplete) {
        onMoveComplete(move);
      }
    }
  });

  // Parent cubies to rotating group when animation starts
  useEffect(() => {
    if (!currentAnimation || !rotatingGroupRef.current || !groupRef.current) return;

    const { spec } = currentAnimation;

    cubieRefs.current.forEach((cubieGroup, key) => {
      const logicalPos = logicalPositions.current.get(key)!;

      if (spec.filter(logicalPos)) {
        // Move this cubie to rotating group
        if (cubieGroup.parent !== rotatingGroupRef.current) {
          rotatingGroupRef.current!.add(cubieGroup);
        }
      } else {
        // Keep in main group
        if (cubieGroup.parent !== groupRef.current) {
          groupRef.current!.add(cubieGroup);
        }
      }
    });
  }, [currentAnimation]);

  return (
    <group ref={groupRef}>
      <group ref={rotatingGroupRef} />
      {cubies}
    </group>
  );
}
