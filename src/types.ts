/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PieceType = 
  | 'general'    // 將/帥
  | 'advisor'    // 士/仕
  | 'minister'   // 象/相
  | 'chariot'    // 車/俥
  | 'horse'      // 馬/傌
  | 'cannon'     // 包/炮
  | 'soldier';   // 卒/兵

export type ChessColor = 'red' | 'black';

export interface Piece {
  id: string;
  type: PieceType;
  color: ChessColor;
  name: string;        // The Chinese character representing the piece
  rank: number;        // Strength rating (7 to 1)
  isFlipped: boolean;  // true = face up, false = face down
  x: number;           // 0 to 3
  y: number;           // 0 to 7
}

export interface Position {
  x: number;
  y: number;
}

export type GameMode = 'vs-ai' | 'pass-and-play';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameStatus = 'setup' | 'playing' | 'drawn' | 'red-win' | 'black-win';

export interface MoveRecord {
  id: string;
  playerColor: ChessColor | null; // null if color not assigned yet
  type: 'flip' | 'move' | 'capture';
  pieceName: string;
  pieceColor: ChessColor;
  from: Position;
  to: Position;
  capturedPieceName?: string;
  capturedPieceColor?: ChessColor;
  timestamp: string;
}

export interface GameState {
  board: (Piece | null)[][]; // 4 rows x 8 cols or 8 rows x 4 cols? Standard dark chess is 4 cols x 8 rows or 8 cols x 4 rows?
  // Let's use 4 columns (x: 0..3) and 8 rows (y: 0..7) to fit perfectly on portrait mobile screens as well as desktops!
  mode: GameMode;
  difficulty: Difficulty;
  playerRedType: 'human' | 'ai'; // 'human' or 'ai'
  playerBlackType: 'human' | 'ai';
  assignedColors: {
    player1: ChessColor | null; // Player who took the first turn
    player2: ChessColor | null;
  };
  turn: ChessColor; // Current active team color ('red' or 'black')
  status: GameStatus;
  history: MoveRecord[];
  noCaptureStepsCount: number; // For counting tie rules (e.g. 50 moves without capture/flip is a draw)
}
