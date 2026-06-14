/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Piece, ChessColor } from '../types';
import { getValidMoves, isValidMove, RANKS } from './gameRules';

// Heuristic piece weights for evaluation
export const PIECE_VALUES: Record<string, number> = {
  general: 1200,   // 將/帥
  advisor: 600,    // 士/仕
  minister: 400,   // 象/相
  chariot: 300,    // 車/俥
  horse: 200,      // 馬/傌
  cannon: 280,     // 炮/包
  soldier: 90,     // 兵/卒
};

export interface AIAction {
  type: 'flip' | 'move';
  // If flip:
  flipPos?: { x: number; y: number };
  // If move:
  moveFrom?: { x: number; y: number };
  moveTo?: { x: number; y: number };
  score?: number;
}

// Check adjacent opponent pieces and assess threat
function getFlippedCellSafetyScore(x: number, y: number, aiColor: ChessColor, board: (Piece | null)[][]): number {
  let safety = 100; // Base safety
  const adjacents = [
    { x: x - 1, y },
    { x: x + 1, y },
    { x, y: y - 1 },
    { x, y: y + 1 },
  ];

  for (const pos of adjacents) {
    if (pos.x >= 0 && pos.x < 4 && pos.y >= 0 && pos.y < 8) {
      const neighbor = board[pos.y][pos.x];
      if (neighbor && neighbor.isFlipped && neighbor.color !== aiColor) {
        // adjacent to a face-up enemy piece! Very dangerous if enemy is high rank.
        // If neighbor is a General (7), it can capture almost anything we flip (except soldier), so it's very dangerous.
        safety -= PIECE_VALUES[neighbor.type] * 0.4;
      }
    }
  }
  return safety;
}

// Evaluate a static board state from the perspective of aiColor
export function evaluateBoard(aiColor: ChessColor, board: (Piece | null)[][]): number {
  let score = 0;
  const oppColor = aiColor === 'red' ? 'black' : 'red';

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const piece = board[y][x];
      if (piece === null) continue;

      if (!piece.isFlipped) {
        // Unflipped pieces have neutral value, but slightly weighted towards centers
        score += 5; 
        continue;
      }

      const pieceVal = PIECE_VALUES[piece.type] || 50;

      if (piece.color === aiColor) {
        score += pieceVal;

        // Is our piece under immediate threat from adjacent enemy?
        let isThreatened = false;
        const adjacents = [
          { x: x - 1, y },
          { x: x + 1, y },
          { x, y: y - 1 },
          { x, y: y + 1 },
        ];

        for (const pos of adjacents) {
          if (pos.x >= 0 && pos.x < 4 && pos.y >= 0 && pos.y < 8) {
            const opp = board[pos.y][pos.x];
            if (opp && opp.isFlipped && opp.color === oppColor) {
              if (isValidMove(opp, x, y, board)) {
                isThreatened = true;
                break;
              }
            }
          }
        }

        // If threatened, deduct value
        if (isThreatened) {
          score -= pieceVal * 0.7; // Major threat penalty
        }

        // Soldiers gain extra bonuses when invading or adjacent to enemy General
        if (piece.type === 'soldier') {
          // Check if adjacent to enemy general
          for (const pos of adjacents) {
            if (pos.x >= 0 && pos.x < 4 && pos.y >= 0 && pos.y < 8) {
              const opp = board[pos.y][pos.x];
              if (opp && opp.isFlipped && opp.color === oppColor && opp.type === 'general') {
                score += 300; // Soldier threat bonus! Can capture General next turn!
              }
            }
          }
        }

      } else {
        // Enemy piece
        score -= pieceVal;

        // Is enemy threatened by us?
        let isThreatenedByUs = false;
        const adjacents = [
          { x: x - 1, y },
          { x: x + 1, y },
          { x, y: y - 1 },
          { x, y: y + 1 },
        ];

        for (const pos of adjacents) {
          if (pos.x >= 0 && pos.x < 4 && pos.y >= 0 && pos.y < 8) {
            const us = board[pos.y][pos.x];
            if (us && us.isFlipped && us.color === aiColor) {
              if (isValidMove(us, x, y, board)) {
                isThreatenedByUs = true;
                break;
              }
            }
          }
        }

        if (isThreatenedByUs) {
          score += pieceVal * 0.4; // Bonus for attacking enemy
        }
      }
    }
  }

  return score;
}

// Find all available actions for an AI player on their turn
export function getAvailableAIExtendedActions(
  aiColor: ChessColor,
  board: (Piece | null)[][]
): AIAction[] {
  const actions: AIAction[] = [];

  // 1. Check all moves/captures for flipped pieces belonging to aiColor
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const piece = board[y][x];
      if (piece && piece.isFlipped && piece.color === aiColor) {
        const moves = getValidMoves(piece, board);
        for (const m of moves) {
          actions.push({
            type: 'move',
            moveFrom: { x: piece.x, y: piece.y },
            moveTo: { x: m.x, y: m.y },
          });
        }
      }
    }
  }

  // 2. Check all unflipped cells that can be flipped (all players can flip any face-down piece)
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const cell = board[y][x];
      if (cell !== null && !cell.isFlipped) {
        actions.push({
          type: 'flip',
          flipPos: { x, y },
        });
      }
    }
  }

  return actions;
}

// Compute the best AI Action
export function selectAIAction(
  aiColor: ChessColor,
  board: (Piece | null)[][],
  difficulty: 'easy' | 'medium' | 'hard'
): AIAction | null {
  const actions = getAvailableAIExtendedActions(aiColor, board);
  if (actions.length === 0) return null;

  // Easy mode: random acts with tiny heuristics
  if (difficulty === 'easy') {
    // 40% chance of random choice, 60% chance of simple greedy capture
    if (Math.random() < 0.40) {
      return actions[Math.floor(Math.random() * actions.length)];
    }
  }

  // Evaluate each action
  const scoredActions = actions.map((act) => {
    let score = -99999;

    if (act.type === 'move' && act.moveFrom && act.moveTo) {
      // Simulate move
      const fromPiece = board[act.moveFrom.y][act.moveFrom.x];
      const targetPiece = board[act.moveTo.y][act.moveTo.x];

      if (fromPiece) {
        // Apply temporary move
        board[act.moveFrom.y][act.moveFrom.x] = null;
        board[act.moveTo.y][act.moveTo.x] = {
          ...fromPiece,
          x: act.moveTo.x,
          y: act.moveTo.y,
        };

        // Static evaluation on simulated board
        score = evaluateBoard(aiColor, board);

        // Add additional immediate capture reward to encourage eating key pieces!
        if (targetPiece) {
          // Eating is awesome
          const targetVal = PIECE_VALUES[targetPiece.type] || 50;
          score += targetVal * 1.5; // Big weight on captures

          // Special Soldier-eating-General combo: huge reward
          if (fromPiece.type === 'soldier' && targetPiece.type === 'general') {
            score += 800;
          }
        }

        // Restore board
        board[act.moveFrom.y][act.moveFrom.x] = fromPiece;
        board[act.moveTo.y][act.moveTo.x] = targetPiece;
      }
    } else if (act.type === 'flip' && act.flipPos) {
      // Flips are uncertain. Evaluate based on surrounding safety.
      // In Medium & Hard, we assess safety to decide which tiles are better to reveal.
      const safety = getFlippedCellSafetyScore(act.flipPos.x, act.flipPos.y, aiColor, board);
      
      // Let's also check if AI has any flipped pieces.
      // If AI has NO active face-up pieces or is in a terrible grid lock, flipping has higher value!
      const activePiecesCount = board.flat().filter(p => p && p.isFlipped && p.color === aiColor).length;
      let desperationBonus = 0;
      if (activePiecesCount === 0) {
        desperationBonus = 150; // Give high priority to flipping since no pieces can move!
      }

      // Medium: slightly random bias, Hard: purely mathematical safety evaluation
      const randomScatter = difficulty === 'medium' ? (Math.random() * 20 - 10) : 0;
      score = evaluateBoard(aiColor, board) + safety * 1.2 + desperationBonus + randomScatter;
    }

    return { ...act, score };
  });

  // Sort candidates descending by score
  scoredActions.sort((a, b) => (b.score || 0) - (a.score || 0));

  if (difficulty === 'medium') {
    // Select from top 3 moves to make AI human-like and versatile
    const candidates = scoredActions.slice(0, Math.min(3, scoredActions.length));
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // Hard mode: Select absolute best move
  return scoredActions[0] || null;
}
