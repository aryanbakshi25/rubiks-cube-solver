/**
 * State Synchronization between 3D Visualization and Cube State
 *
 * This module maintains perfect synchronization between:
 * 1. The mathematical cube state (CubeState) used by the solver
 * 2. The 3D visual representation (Three.js meshes)
 *
 * Key principle: The mathematical state is the source of truth.
 * The 3D visualization is derived from it.
 */

import { CubeState, FaceState } from '../cube/CubeState';
import { CubiePosition, rotatePosition, getRotationSpec, positionKey } from './rotation';
import { Face, CubeColor, COLOR_HEX } from '../cube/colors';
import { Move } from '../cube/moves';

/**
 * Cubie data structure linking 3D position to sticker colors
 */
export interface CubieData {
  position: CubiePosition;
  stickers: {
    top?: CubeColor;    // +Y
    bottom?: CubeColor; // -Y
    front?: CubeColor;  // +Z
    back?: CubeColor;   // -Z
    right?: CubeColor;  // +X
    left?: CubeColor;   // -X
  };
}

/**
 * Convert cube state to cubie data array
 * This maps the face-based representation to position-based 3D representation
 */
export function cubeStateToDebug(cube: CubeState): CubieData[] {
  const cubies: CubieData[] = [];

  // Map face positions to 3D coordinates
  const faceMapping = {
    [Face.U]: { y: 1, axis: 'y' as const, face: 'top' as const },
    [Face.D]: { y: -1, axis: 'y' as const, face: 'bottom' as const },
    [Face.F]: { z: 1, axis: 'z' as const, face: 'front' as const },
    [Face.B]: { z: -1, axis: 'z' as const, face: 'back' as const },
    [Face.R]: { x: 1, axis: 'x' as const, face: 'right' as const },
    [Face.L]: { x: -1, axis: 'x' as const, face: 'left' as const },
  };

  // For each face position (0-8), determine 3D coordinates
  const positionsOnFace = [
    [-1, 1], [0, 1], [1, 1],   // top row
    [-1, 0], [0, 0], [1, 0],   // middle row
    [-1, -1], [0, -1], [1, -1] // bottom row
  ];

  for (let faceIndex = 0; faceIndex < 6; faceIndex++) {
    const face = cube.faces[faceIndex];
    const mapping = faceMapping[faceIndex as Face];

    for (let i = 0; i < 9; i++) {
      const color = face[i];
      const [u, v] = positionsOnFace[i];

      let position: CubiePosition;

      // Convert 2D face position to 3D cube position
      if (mapping.axis === 'y') {
        position = { x: u as -1 | 0 | 1, y: mapping.y as -1 | 0 | 1, z: -v as -1 | 0 | 1 };
      } else if (mapping.axis === 'z') {
        position = { x: u as -1 | 0 | 1, y: v as -1 | 0 | 1, z: mapping.z as -1 | 0 | 1 };
      } else { // x axis
        position = { x: mapping.x as -1 | 0 | 1, y: v as -1 | 0 | 1, z: -u as -1 | 0 | 1 };
      }

      // Find or create cubie
      let cubie = cubies.find(c =>
        c.position.x === position.x &&
        c.position.y === position.y &&
        c.position.z === position.z
      );

      if (!cubie) {
        cubie = { position, stickers: {} };
        cubies.push(cubie);
      }

      // Assign sticker color
      cubie.stickers[mapping.face] = color;
    }
  }

  return cubies;
}

/**
 * Get sticker color for a cubie at a specific position
 */
export function getStickerColors(cube: CubeState, pos: CubiePosition): CubieData['stickers'] {
  const stickers: CubieData['stickers'] = {};

  // Check each face
  if (pos.y === 1) { // Top face (U)
    const index = getFaceIndex(pos.x, pos.z, 'y');
    stickers.top = cube.faces[Face.U][index];
  }
  if (pos.y === -1) { // Bottom face (D)
    const index = getFaceIndex(pos.x, -pos.z, 'y');
    stickers.bottom = cube.faces[Face.D][index];
  }
  if (pos.z === 1) { // Front face (F)
    const index = getFaceIndex(pos.x, pos.y, 'z');
    stickers.front = cube.faces[Face.F][index];
  }
  if (pos.z === -1) { // Back face (B)
    const index = getFaceIndex(-pos.x, pos.y, 'z');
    stickers.back = cube.faces[Face.B][index];
  }
  if (pos.x === 1) { // Right face (R)
    const index = getFaceIndex(-pos.z, pos.y, 'x');
    stickers.right = cube.faces[Face.R][index];
  }
  if (pos.x === -1) { // Left face (L)
    const index = getFaceIndex(pos.z, pos.y, 'x');
    stickers.left = cube.faces[Face.L][index];
  }

  return stickers;
}

/**
 * Get the face array index from 2D coordinates
 */
function getFaceIndex(u: number, v: number, axis: 'x' | 'y' | 'z'): number {
  // Convert from [-1, 0, 1] to [0, 1, 2]
  const x = u + 1;
  const y = 1 - v; // Flip Y for proper orientation

  return y * 3 + x;
}

/**
 * Update cubie positions after a move
 */
export function updateCubiePositions(
  positions: Map<string, CubiePosition>,
  move: Move
): Map<string, CubiePosition> {
  const spec = getRotationSpec(move);
  const newPositions = new Map<string, CubiePosition>();

  positions.forEach((pos, key) => {
    if (spec.filter(pos)) {
      // This cubie is affected by the rotation
      const newPos = rotatePosition(pos, spec.axis, spec.angle);
      newPositions.set(key, newPos);
    } else {
      // This cubie is not affected
      newPositions.set(key, pos);
    }
  });

  return newPositions;
}

/**
 * Create position map from cubie positions
 */
export function createPositionMap(positions: CubiePosition[]): Map<string, CubiePosition> {
  const map = new Map<string, CubiePosition>();
  positions.forEach(pos => {
    map.set(positionKey(pos), pos);
  });
  return map;
}
