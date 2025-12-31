/**
 * 3D Rotation Mathematics for Rubik's Cube
 *
 * This module handles the geometric transformations for rotating cube faces.
 * It uses Three.js matrix operations to:
 * 1. Group cubies that belong to a face
 * 2. Rotate them together
 * 3. Re-parent them back to world space with updated positions
 */

import * as THREE from 'three';
import { Move } from '../cube/moves';

/**
 * Cubie position in 3D space
 * Coordinates range from -1 to 1 on each axis
 */
export interface CubiePosition {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
  z: -1 | 0 | 1;
}

/**
 * Get all cubie positions (27 total)
 */
export function getAllCubiePositions(): CubiePosition[] {
  const positions: CubiePosition[] = [];
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        positions.push({ x: x as -1 | 0 | 1, y: y as -1 | 0 | 1, z: z as -1 | 0 | 1 });
      }
    }
  }
  return positions;
}

/**
 * Rotation axis and direction for each move
 */
export interface RotationSpec {
  axis: 'x' | 'y' | 'z';
  angle: number; // in radians
  filter: (pos: CubiePosition) => boolean;
}

/**
 * Get the rotation specification for a move
 */
export function getRotationSpec(move: Move): RotationSpec {
  const face = move[0];
  const modifier = move.slice(1);

  // Base angle (90 degrees clockwise)
  let angle = Math.PI / 2;

  if (modifier === '\'') {
    angle = -Math.PI / 2; // counter-clockwise
  } else if (modifier === '2') {
    angle = Math.PI; // 180 degrees
  }

  switch (face) {
    case 'U':
      return {
        axis: 'y',
        angle: angle,
        filter: (pos) => pos.y === 1,
      };

    case 'D':
      return {
        axis: 'y',
        angle: -angle, // opposite direction
        filter: (pos) => pos.y === -1,
      };

    case 'F':
      return {
        axis: 'z',
        angle: angle,
        filter: (pos) => pos.z === 1,
      };

    case 'B':
      return {
        axis: 'z',
        angle: -angle, // opposite direction
        filter: (pos) => pos.z === -1,
      };

    case 'R':
      return {
        axis: 'x',
        angle: angle,
        filter: (pos) => pos.x === 1,
      };

    case 'L':
      return {
        axis: 'x',
        angle: -angle, // opposite direction
        filter: (pos) => pos.x === -1,
      };

    default:
      throw new Error(`Invalid move: ${move}`);
  }
}

/**
 * Apply a rotation to a position vector
 */
export function rotatePosition(
  pos: CubiePosition,
  axis: 'x' | 'y' | 'z',
  angle: number
): CubiePosition {
  const vec = new THREE.Vector3(pos.x, pos.y, pos.z);
  const rotationMatrix = new THREE.Matrix4();

  if (axis === 'x') {
    rotationMatrix.makeRotationX(angle);
  } else if (axis === 'y') {
    rotationMatrix.makeRotationY(angle);
  } else {
    rotationMatrix.makeRotationZ(angle);
  }

  vec.applyMatrix4(rotationMatrix);

  // Round to nearest integer to avoid floating point errors
  return {
    x: Math.round(vec.x) as -1 | 0 | 1,
    y: Math.round(vec.y) as -1 | 0 | 1,
    z: Math.round(vec.z) as -1 | 0 | 1,
  };
}

/**
 * Animation state for a rotation
 */
export interface RotationAnimation {
  move: Move;
  progress: number; // 0 to 1
  spec: RotationSpec;
}

/**
 * Calculate the current rotation angle for an animation
 */
export function getCurrentRotationAngle(animation: RotationAnimation): number {
  return animation.spec.angle * animation.progress;
}

/**
 * Easing function for smooth animation (ease-in-out)
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Position key for cubie map (used for efficient lookup)
 */
export function positionKey(pos: CubiePosition): string {
  return `${pos.x},${pos.y},${pos.z}`;
}

/**
 * Parse position key back to CubiePosition
 */
export function parsePositionKey(key: string): CubiePosition {
  const [x, y, z] = key.split(',').map(Number);
  return { x: x as -1 | 0 | 1, y: y as -1 | 0 | 1, z: z as -1 | 0 | 1 };
}
