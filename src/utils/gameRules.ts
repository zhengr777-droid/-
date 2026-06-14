/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Piece, PieceType, ChessColor, GameStatus } from '../types';

// Constants for ranks
export const RANKS: Record<PieceType, number> = {
  general: 7,
  advisor: 6,
  minister: 5,
  chariot: 4,
  horse: 3,
  cannon: 2,
  soldier: 1,
};

// Create the complete deck of 32 pieces
export function createPieces(): Omit<Piece, 'x' | 'y'>[] {
  const pieces: Omit<Piece, 'x' | 'y'>[] = [];

  // Helper to add pieces
  const add = (type: PieceType, color: ChessColor, name: string, count: number) => {
    for (let i = 0; i < count; i++) {
      pieces.push({
        id: `${color}-${type}-${i}`,
        type,
        color,
        name,
        rank: RANKS[type],
        isFlipped: false,
      });
    }
  };

  // Red Side
  add('general', 'red', '帥', 1);
  add('advisor', 'red', '仕', 2);
  add('minister', 'red', '相', 2);
  add('chariot', 'red', '俥', 2);
  add('horse', 'red', '傌', 2);
  add('cannon', 'red', '炮', 2);
  add('soldier', 'red', '兵', 5);

  // Black Side
  add('general', 'black', '將', 1);
  add('advisor', 'black', '士', 2);
  add('minister', 'black', '象', 2);
  add('chariot', 'black', '車', 2);
  add('horse', 'black', '馬', 2);
  add('cannon', 'black', '包', 2);
  add('soldier', 'black', '卒', 5);

  return pieces;
}

// Shuffles pieces and places them on a 4x8 board
export function initializeBoard(): (Piece | null)[][] {
  const deck = createPieces();
  
  // Fisher-Yates Shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  // Generate 4 columns x 8 rows matrix (standard representation)
  // We'll use 8 rows (y: 0..7) and 4 columns (x: 0..3)
  const board: (Piece | null)[][] = Array(8)
    .fill(null)
    .map(() => Array(4).fill(null));

  let index = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const p = deck[index++];
      board[y][x] = {
        ...p,
        x,
        y,
      };
    }
  }

  return board;
}

// Check if a cell is within bounds
export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < 4 && y >= 0 && y < 8;
}

// Count pieces of any color in orthogonal path between (x1, y1) and (x2, y2)
// Excludes the starting cell and the ending cell
// Returns null if not on the same straight line
export function countBetween(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  board: (Piece | null)[][]
): number | null {
  if (x1 !== x2 && y1 !== y2) return null; // Not orthogonal

  let count = 0;
  if (x1 === x2) {
    // Vertical line
    const startY = Math.min(y1, y2);
    const endY = Math.max(y1, y2);
    for (let y = startY + 1; y < endY; y++) {
      if (board[y][x1] !== null) {
        count++;
      }
    }
  } else {
    // Horizontal line
    const startX = Math.min(x1, x2);
    const endX = Math.max(x1, x2);
    for (let x = startX + 1; x < endX; x++) {
      if (board[y1][x] !== null) {
        count++;
      }
    }
  }
  return count;
}

// Determines if piece at (px, py) can capture piece at (tx, ty)
export function canCaptureRank(attackerType: PieceType, attackerRank: number, targetType: PieceType, targetRank: number): boolean {
  // Cannon has separate rules (handled via jump)
  if (attackerType === 'cannon') {
    // A Cannon can capture any piece ranks 1 to 7 once jumping is satisfied
    return true;
  }

  // General (7) eats general (7) and advisor (6) down to Cannon (2), but NOT Soldier (1)
  if (attackerType === 'general') {
    return targetType !== 'soldier';
  }

  // Soldier (1) eats Soldier (1) and General (7) only
  if (attackerType === 'soldier') {
    return targetType === 'general' || targetType === 'soldier';
  }

  // Other units (Advisor 6, Minister 5, Chariot 4, Horse 3) eat equal or lesser rank
  return attackerRank >= targetRank;
}

// Checks if moving from piece location to (tx, ty) is valid according to chess rules
export function isValidMove(
  piece: Piece,
  tx: number,
  ty: number,
  board: (Piece | null)[][]
): boolean {
  if (!inBounds(tx, ty)) return false;
  
  // Can't move onto itself
  if (piece.x === tx && piece.y === ty) return false;

  // Must be face up to move
  if (!piece.isFlipped) return false;

  const targetPiece = board[ty][tx];

  // If the target square is empty
  if (targetPiece === null) {
    // Regular move distance is exactly 1 step orthogonally
    const dx = Math.abs(piece.x - tx);
    const dy = Math.abs(piece.y - ty);
    return (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
  }

  // If the target square has a piece:
  // Must be of the opponent's color
  if (targetPiece.color === piece.color) return false;

  // Target piece must be flipped/visible to be captured
  if (!targetPiece.isFlipped) return false;

  // Special rules: Canons (跳吃)
  if (piece.type === 'cannon') {
    // Cannon must jump over exactly ONE piece to capture any opponent's piece
    const bridgeCount = countBetween(piece.x, piece.y, tx, ty, board);
    if (bridgeCount === null) return false; // Not in same line
    return bridgeCount === 1;
  } else {
    // Non-cannon pieces capture adjacent orthogonally (distance 1)
    const dx = Math.abs(piece.x - tx);
    const dy = Math.abs(piece.y - ty);
    const isAdjacent = (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
    if (!isAdjacent) return false;

    // Check rank rules
    return canCaptureRank(piece.type, piece.rank, targetPiece.type, targetPiece.rank);
  }
}

// Get all possible valid moves for a given piece on the board
export function getValidMoves(piece: Piece, board: (Piece | null)[][]): { x: number; y: number; isCapture: boolean }[] {
  const moves: { x: number; y: number; isCapture: boolean }[] = [];
  if (!piece.isFlipped) return moves;

  if (piece.type === 'cannon') {
    // Cannon can move to orthogonally adjacent empty cells
    const adjacents = [
      { x: piece.x - 1, y: piece.y },
      { x: piece.x + 1, y: piece.y },
      { x: piece.x, y: piece.y - 1 },
      { x: piece.x, y: piece.y + 1 },
    ];
    for (const pos of adjacents) {
      if (inBounds(pos.x, pos.y) && board[pos.y][pos.x] === null) {
        moves.push({ x: pos.x, y: pos.y, isCapture: false });
      }
    }

    // Cannon can capture pieces on orthogonal lines if there is exactly 1 bridge piece
    // Check all 4 directions
    const directions = [
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
    ];

    for (const dir of directions) {
      let nx = piece.x + dir.dx;
      let ny = piece.y + dir.dy;
      let bridgeFound = false;

      while (inBounds(nx, ny)) {
        const current = board[ny][nx];
        if (current !== null) {
          if (!bridgeFound) {
            bridgeFound = true; // First piece seen - bridge found
          } else {
            // Second piece seen - potential capture target!
            if (current.color !== piece.color && current.isFlipped) {
              moves.push({ x: nx, y: ny, isCapture: true });
            }
            break; // Stop looking after the second piece
          }
        }
        nx += dir.dx;
        ny += dir.dy;
      }
    }
  } else {
    // Standard pieces can only move/capture adjacent
    const adjacents = [
      { x: piece.x - 1, y: piece.y },
      { x: piece.x + 1, y: piece.y },
      { x: piece.x, y: piece.y - 1 },
      { x: piece.x, y: piece.y + 1 },
    ];

    for (const pos of adjacents) {
      if (isValidMove(piece, pos.x, pos.y, board)) {
        const isCap = board[pos.y][pos.x] !== null;
        moves.push({ x: pos.x, y: pos.y, isCapture: isCap });
      }
    }
  }

  return moves;
}

// Count total available actions (including flips) for a color
// If color is null (no colors assigned yet), anyone can flip any unflipped piece.
export function hasActionsAvailable(color: ChessColor, board: (Piece | null)[][]): {
  canFlip: boolean;
  canMove: boolean;
} {
  let hasUnflipped = false;
  let hasMovablePiece = false;

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const p = board[y][x];
      if (p !== null) {
        if (!p.isFlipped) {
          hasUnflipped = true;
        } else if (p.color === color) {
          const moves = getValidMoves(p, board);
          if (moves.length > 0) {
            hasMovablePiece = true;
          }
        }
      }
    }
  }

  return {
    canFlip: hasUnflipped,
    canMove: hasMovablePiece,
  };
}

// Returns the count of active face-up pieces left on the board for a color
export function countActivePieces(color: ChessColor, board: (Piece | null)[][]): number {
  let count = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const p = board[y][x];
      if (p !== null && p.color === color) {
        count++;
      }
    }
  }
  return count;
}

// Checks if the game has ended and returns the status
export function checkGameStatus(
  board: (Piece | null)[][],
  assignedColorRed: ChessColor | null,
  assignedColorBlack: ChessColor | null,
  turn: ChessColor,
  noCaptureStepsCount: number
): GameStatus {
  // If no colors are assigned yet, game is setup/playing
  if (!assignedColorRed) return 'playing';

  // Tie rule: 50 moves (or 60, let's use 50) without capturing or flipping
  if (noCaptureStepsCount >= 60) {
    return 'drawn';
  }

  const redCount = countActivePieces('red', board);
  const blackCount = countActivePieces('black', board);

  // If one side has literally 0 pieces left, opponent wins
  if (redCount === 0 && blackCount > 0) {
    // If there are still face down pieces, the side with 0 active pieces hasn't necessarily lost if they have face down pieces!
    // Wait, are there remaining unflipped pieces?
    let hasUnflipped = false;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        if (board[y][x] && !board[y][x]?.isFlipped) {
          hasUnflipped = true;
          break;
        }
      }
    }
    if (!hasUnflipped) {
      return 'black-win';
    }
  }
  if (blackCount === 0 && redCount > 0) {
    let hasUnflipped = false;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 4; x++) {
        if (board[y][x] && !board[y][x]?.isFlipped) {
          hasUnflipped = true;
          break;
        }
      }
    }
    if (!hasUnflipped) {
      return 'red-win';
    }
  }

  // What if there are pieces but the active side has NO valid actions at all (stalemate)?
  const status = hasActionsAvailable(turn, board);
  if (!status.canFlip && !status.canMove) {
    // Stalemate! The active player cannot do anything, so they lose, or the player with more material wins.
    // Standard rule in Anqi: If a player is stalemated (no move, no flip), they lose!
    return turn === 'red' ? 'black-win' : 'red-win';
  }

  return 'playing';
}
