'use client';

/**
 * Cubie Component: Individual cube piece in 3D space
 *
 * Each cubie is a 0.95x0.95x0.95 cube (slightly smaller than 1.0 to show gaps)
 * Positioned at integer coordinates (-1, 0, 1) on each axis
 */

import React, { useRef, useMemo } from 'react';
import { Mesh } from 'three';
import { CubeColor, COLOR_HEX } from '@/lib/cube/colors';
import { CubiePosition } from '@/lib/three/rotation';

interface CubieProps {
  position: CubiePosition;
  stickers: {
    top?: CubeColor;
    bottom?: CubeColor;
    front?: CubeColor;
    back?: CubeColor;
    right?: CubeColor;
    left?: CubeColor;
  };
}

const CUBIE_SIZE = 0.95;
const STICKER_DEPTH = 0.01;
const BLACK = '#000000';

export function Cubie({ position, stickers }: CubieProps) {
  const meshRef = useRef<Mesh>(null);

  // Sticker materials (only create for visible faces)
  const materials = useMemo(() => {
    return [
      stickers.right ? COLOR_HEX[stickers.right] : BLACK,   // right (+X)
      stickers.left ? COLOR_HEX[stickers.left] : BLACK,     // left (-X)
      stickers.top ? COLOR_HEX[stickers.top] : BLACK,       // top (+Y)
      stickers.bottom ? COLOR_HEX[stickers.bottom] : BLACK, // bottom (-Y)
      stickers.front ? COLOR_HEX[stickers.front] : BLACK,   // front (+Z)
      stickers.back ? COLOR_HEX[stickers.back] : BLACK,     // back (-Z)
    ];
  }, [stickers]);

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Main cubie body (black) */}
      <mesh ref={meshRef}>
        <boxGeometry args={[CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE]} />
        <meshStandardMaterial color={BLACK} />
      </mesh>

      {/* Stickers (colored faces) */}
      {stickers.right !== undefined && (
        <mesh position={[CUBIE_SIZE / 2 + STICKER_DEPTH, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.right]} />
        </mesh>
      )}

      {stickers.left !== undefined && (
        <mesh position={[-CUBIE_SIZE / 2 - STICKER_DEPTH, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.left]} />
        </mesh>
      )}

      {stickers.top !== undefined && (
        <mesh position={[0, CUBIE_SIZE / 2 + STICKER_DEPTH, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.top]} />
        </mesh>
      )}

      {stickers.bottom !== undefined && (
        <mesh position={[0, -CUBIE_SIZE / 2 - STICKER_DEPTH, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.bottom]} />
        </mesh>
      )}

      {stickers.front !== undefined && (
        <mesh position={[0, 0, CUBIE_SIZE / 2 + STICKER_DEPTH]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.front]} />
        </mesh>
      )}

      {stickers.back !== undefined && (
        <mesh position={[0, 0, -CUBIE_SIZE / 2 - STICKER_DEPTH]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[CUBIE_SIZE * 0.9, CUBIE_SIZE * 0.9]} />
          <meshStandardMaterial color={COLOR_HEX[stickers.back]} />
        </mesh>
      )}
    </group>
  );
}
