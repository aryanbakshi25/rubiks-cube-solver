/**
 * Color definitions for the Rubik's Cube
 * Standard color scheme: White-Yellow, Green-Blue, Red-Orange
 */

export enum CubeColor {
  WHITE = 0,   // U (Up)
  YELLOW = 1,  // D (Down)
  GREEN = 2,   // F (Front)
  BLUE = 3,    // B (Back)
  RED = 4,     // R (Right)
  ORANGE = 5,  // L (Left)
}

export const COLOR_HEX = {
  [CubeColor.WHITE]: '#FFFFFF',
  [CubeColor.YELLOW]: '#FFFF00',
  [CubeColor.GREEN]: '#00FF00',
  [CubeColor.BLUE]: '#0000FF',
  [CubeColor.RED]: '#FF0000',
  [CubeColor.ORANGE]: '#FF8800',
};

export const COLOR_NAMES = {
  [CubeColor.WHITE]: 'White',
  [CubeColor.YELLOW]: 'Yellow',
  [CubeColor.GREEN]: 'Green',
  [CubeColor.BLUE]: 'Blue',
  [CubeColor.RED]: 'Red',
  [CubeColor.ORANGE]: 'Orange',
};

// Face indices
export enum Face {
  U = 0, // Up (White)
  D = 1, // Down (Yellow)
  F = 2, // Front (Green)
  B = 3, // Back (Blue)
  R = 4, // Right (Red)
  L = 5, // Left (Orange)
}

export const FACE_COLORS = {
  [Face.U]: CubeColor.WHITE,
  [Face.D]: CubeColor.YELLOW,
  [Face.F]: CubeColor.GREEN,
  [Face.B]: CubeColor.BLUE,
  [Face.R]: CubeColor.RED,
  [Face.L]: CubeColor.ORANGE,
};
