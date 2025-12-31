/**
 * CubeState: Mathematical representation of a 3x3x3 Rubik's Cube
 *
 * Representation:
 * - Each face is a 3x3 array (9 stickers)
 * - Faces indexed as: U(0), D(1), F(2), B(3), R(4), L(5)
 * - Each face indexed as:
 *     0 1 2
 *     3 4 5
 *     6 7 8
 */

import { CubeColor, Face, FACE_COLORS } from './colors';
import { Move, inverseMove } from './moves';

export type FaceState = [
  CubeColor, CubeColor, CubeColor,
  CubeColor, CubeColor, CubeColor,
  CubeColor, CubeColor, CubeColor
];

export class CubeState {
  // 6 faces, each with 9 stickers
  faces: [FaceState, FaceState, FaceState, FaceState, FaceState, FaceState];

  constructor(faces?: [FaceState, FaceState, FaceState, FaceState, FaceState, FaceState]) {
    if (faces) {
      this.faces = faces;
    } else {
      // Initialize solved cube
      this.faces = [
        this.createSolvedFace(Face.U),
        this.createSolvedFace(Face.D),
        this.createSolvedFace(Face.F),
        this.createSolvedFace(Face.B),
        this.createSolvedFace(Face.R),
        this.createSolvedFace(Face.L),
      ];
    }
  }

  private createSolvedFace(face: Face): FaceState {
    const color = FACE_COLORS[face];
    return [color, color, color, color, color, color, color, color, color];
  }

  /**
   * Clone the cube state
   */
  clone(): CubeState {
    const newFaces = this.faces.map(face => [...face]) as [FaceState, FaceState, FaceState, FaceState, FaceState, FaceState];
    return new CubeState(newFaces);
  }

  /**
   * Check if cube is solved
   */
  isSolved(): boolean {
    return this.faces.every((face, faceIndex) =>
      face.every(color => color === FACE_COLORS[faceIndex as Face])
    );
  }

  /**
   * Apply a move to the cube
   */
  applyMove(move: Move): void {
    const face = move[0] as 'U' | 'D' | 'F' | 'B' | 'R' | 'L';
    const modifier = move.slice(1);

    if (modifier === '2') {
      this.applyBasicMove(face);
      this.applyBasicMove(face);
    } else if (modifier === '\'') {
      // Counter-clockwise = 3 clockwise rotations
      this.applyBasicMove(face);
      this.applyBasicMove(face);
      this.applyBasicMove(face);
    } else {
      this.applyBasicMove(face);
    }
  }

  /**
   * Apply multiple moves
   */
  applyMoves(moves: Move[]): void {
    moves.forEach(move => this.applyMove(move));
  }

  /**
   * Apply a basic 90° clockwise move
   */
  private applyBasicMove(face: 'U' | 'D' | 'F' | 'B' | 'R' | 'L'): void {
    switch (face) {
      case 'U': this.moveU(); break;
      case 'D': this.moveD(); break;
      case 'F': this.moveF(); break;
      case 'B': this.moveB(); break;
      case 'R': this.moveR(); break;
      case 'L': this.moveL(); break;
    }
  }

  /**
   * Rotate a face 90° clockwise
   */
  private rotateFaceCW(faceIndex: Face): void {
    const face = this.faces[faceIndex];
    const temp = face[0];
    face[0] = face[6];
    face[6] = face[8];
    face[8] = face[2];
    face[2] = temp;

    const temp2 = face[1];
    face[1] = face[3];
    face[3] = face[7];
    face[7] = face[5];
    face[5] = temp2;
  }

  /**
   * U move: Rotate top face clockwise
   */
  private moveU(): void {
    this.rotateFaceCW(Face.U);

    // Cycle the top row of F, R, B, L
    const temp = [this.faces[Face.F][0], this.faces[Face.F][1], this.faces[Face.F][2]];

    this.faces[Face.F][0] = this.faces[Face.R][0];
    this.faces[Face.F][1] = this.faces[Face.R][1];
    this.faces[Face.F][2] = this.faces[Face.R][2];

    this.faces[Face.R][0] = this.faces[Face.B][0];
    this.faces[Face.R][1] = this.faces[Face.B][1];
    this.faces[Face.R][2] = this.faces[Face.B][2];

    this.faces[Face.B][0] = this.faces[Face.L][0];
    this.faces[Face.B][1] = this.faces[Face.L][1];
    this.faces[Face.B][2] = this.faces[Face.L][2];

    this.faces[Face.L][0] = temp[0];
    this.faces[Face.L][1] = temp[1];
    this.faces[Face.L][2] = temp[2];
  }

  /**
   * D move: Rotate bottom face clockwise
   */
  private moveD(): void {
    this.rotateFaceCW(Face.D);

    // Cycle the bottom row of F, L, B, R (opposite of U)
    const temp = [this.faces[Face.F][6], this.faces[Face.F][7], this.faces[Face.F][8]];

    this.faces[Face.F][6] = this.faces[Face.L][6];
    this.faces[Face.F][7] = this.faces[Face.L][7];
    this.faces[Face.F][8] = this.faces[Face.L][8];

    this.faces[Face.L][6] = this.faces[Face.B][6];
    this.faces[Face.L][7] = this.faces[Face.B][7];
    this.faces[Face.L][8] = this.faces[Face.B][8];

    this.faces[Face.B][6] = this.faces[Face.R][6];
    this.faces[Face.B][7] = this.faces[Face.R][7];
    this.faces[Face.B][8] = this.faces[Face.R][8];

    this.faces[Face.R][6] = temp[0];
    this.faces[Face.R][7] = temp[1];
    this.faces[Face.R][8] = temp[2];
  }

  /**
   * F move: Rotate front face clockwise
   */
  private moveF(): void {
    this.rotateFaceCW(Face.F);

    // Cycle pieces around front
    const temp = [this.faces[Face.U][6], this.faces[Face.U][7], this.faces[Face.U][8]];

    this.faces[Face.U][6] = this.faces[Face.L][8];
    this.faces[Face.U][7] = this.faces[Face.L][5];
    this.faces[Face.U][8] = this.faces[Face.L][2];

    this.faces[Face.L][2] = this.faces[Face.D][0];
    this.faces[Face.L][5] = this.faces[Face.D][1];
    this.faces[Face.L][8] = this.faces[Face.D][2];

    this.faces[Face.D][0] = this.faces[Face.R][6];
    this.faces[Face.D][1] = this.faces[Face.R][3];
    this.faces[Face.D][2] = this.faces[Face.R][0];

    this.faces[Face.R][0] = temp[0];
    this.faces[Face.R][3] = temp[1];
    this.faces[Face.R][6] = temp[2];
  }

  /**
   * B move: Rotate back face clockwise
   */
  private moveB(): void {
    this.rotateFaceCW(Face.B);

    // Cycle pieces around back
    const temp = [this.faces[Face.U][0], this.faces[Face.U][1], this.faces[Face.U][2]];

    this.faces[Face.U][0] = this.faces[Face.R][2];
    this.faces[Face.U][1] = this.faces[Face.R][5];
    this.faces[Face.U][2] = this.faces[Face.R][8];

    this.faces[Face.R][2] = this.faces[Face.D][8];
    this.faces[Face.R][5] = this.faces[Face.D][7];
    this.faces[Face.R][8] = this.faces[Face.D][6];

    this.faces[Face.D][6] = this.faces[Face.L][0];
    this.faces[Face.D][7] = this.faces[Face.L][3];
    this.faces[Face.D][8] = this.faces[Face.L][6];

    this.faces[Face.L][0] = temp[2];
    this.faces[Face.L][3] = temp[1];
    this.faces[Face.L][6] = temp[0];
  }

  /**
   * R move: Rotate right face clockwise
   */
  private moveR(): void {
    this.rotateFaceCW(Face.R);

    // Cycle pieces around right
    const temp = [this.faces[Face.F][2], this.faces[Face.F][5], this.faces[Face.F][8]];

    this.faces[Face.F][2] = this.faces[Face.D][2];
    this.faces[Face.F][5] = this.faces[Face.D][5];
    this.faces[Face.F][8] = this.faces[Face.D][8];

    this.faces[Face.D][2] = this.faces[Face.B][6];
    this.faces[Face.D][5] = this.faces[Face.B][3];
    this.faces[Face.D][8] = this.faces[Face.B][0];

    this.faces[Face.B][0] = this.faces[Face.U][8];
    this.faces[Face.B][3] = this.faces[Face.U][5];
    this.faces[Face.B][6] = this.faces[Face.U][2];

    this.faces[Face.U][2] = temp[0];
    this.faces[Face.U][5] = temp[1];
    this.faces[Face.U][8] = temp[2];
  }

  /**
   * L move: Rotate left face clockwise
   */
  private moveL(): void {
    this.rotateFaceCW(Face.L);

    // Cycle pieces around left
    const temp = [this.faces[Face.F][0], this.faces[Face.F][3], this.faces[Face.F][6]];

    this.faces[Face.F][0] = this.faces[Face.U][0];
    this.faces[Face.F][3] = this.faces[Face.U][3];
    this.faces[Face.F][6] = this.faces[Face.U][6];

    this.faces[Face.U][0] = this.faces[Face.B][8];
    this.faces[Face.U][3] = this.faces[Face.B][5];
    this.faces[Face.U][6] = this.faces[Face.B][2];

    this.faces[Face.B][2] = this.faces[Face.D][6];
    this.faces[Face.B][5] = this.faces[Face.D][3];
    this.faces[Face.B][8] = this.faces[Face.D][0];

    this.faces[Face.D][0] = temp[0];
    this.faces[Face.D][3] = temp[1];
    this.faces[Face.D][6] = temp[2];
  }

  /**
   * Get a hash of the cube state for pattern database
   */
  getHash(): string {
    return this.faces.map(face => face.join(',')).join('|');
  }

  /**
   * Scramble the cube with random moves
   */
  scramble(numMoves: number = 20): Move[] {
    const moves: Move[] = [];
    const moveOptions: Move[] = ['U', 'D', 'F', 'B', 'R', 'L', 'U\'', 'D\'', 'F\'', 'B\'', 'R\'', 'L\'', 'U2', 'D2', 'F2', 'B2', 'R2', 'L2'];

    for (let i = 0; i < numMoves; i++) {
      const move = moveOptions[Math.floor(Math.random() * moveOptions.length)];
      moves.push(move);
      this.applyMove(move);
    }

    return moves;
  }
}
