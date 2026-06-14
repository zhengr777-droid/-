/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Piece, Position, ChessColor } from '../types';
import { getValidMoves } from '../utils/gameRules';
import { HelpCircle, Sparkles } from 'lucide-react';

interface ChessBoardProps {
  board: (Piece | null)[][];
  selectedPiece: Piece | null;
  activeColor: ChessColor;
  assignedColors: {
    player1: ChessColor | null;
    player2: ChessColor | null;
  };
  isAITurn: boolean;
  onCellClick: (x: number, y: number) => void;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  board,
  selectedPiece,
  activeColor,
  assignedColors,
  isAITurn,
  onCellClick,
}) => {
  // Compute valid moves for the selected piece
  const highlightedMoves = selectedPiece ? getValidMoves(selectedPiece, board) : [];

  const getMoveTypeAt = (x: number, y: number) => {
    const found = highlightedMoves.find((m) => m.x === x && m.y === y);
    if (!found) return null;
    return found.isCapture ? 'capture' : 'move';
  };

  return (
    <div className="relative flex flex-col items-center bg-[#0F0F0F] p-6 rounded-2xl border border-bronze shadow-[0_0_50px_rgba(0,0,0,0.8)] max-w-full">
      {/* Visual board decorative rails */}
      <div className="absolute inset-x-0 -top-3 flex justify-between px-8 text-[9px] font-mono text-gold/40 font-bold tracking-[0.2em] pointer-events-none select-none">
        <span>COLUMNS 1-4</span>
        <span>ROWS 1-8</span>
      </div>

      {/* Main Board Area */}
      <div 
        className="grid grid-cols-4 grid-rows-8 gap-2.5 bg-wood p-3.5 rounded-lg border-4 border-bronze shadow-[inset_0_4px_24px_rgba(0,0,0,0.9)] relative"
        style={{
          width: 'min(100%, 340px)',
          aspectRatio: '4/8',
        }}
      >
        {/* Draw subtle grid background lines (traditional Chinese Chess crosshairs) */}
        <div className="absolute inset-0 grid grid-cols-4 grid-rows-8 p-3.5 pointer-events-none opacity-30">
          {Array(8).fill(null).map((_, r) => (
            Array(4).fill(null).map((_, c) => {
              const isLastRow = r === 7;
              const isLastCol = c === 3;
              return (
                <div 
                  key={`${r}-${c}`} 
                  className={`relative ${!isLastRow ? 'border-b border-dashed border-gold/15' : ''} ${!isLastCol ? 'border-r border-dashed border-gold/15' : ''}`}
                >
                  <span className="absolute -bottom-[5px] -right-[5px] text-[8px] text-gold/25 font-mono">+</span>
                </div>
              );
            })
          ))}
        </div>

        {/* Tiles of the board */}
        {board.map((row, y) =>
          row.map((piece, x) => {
            const isSelected = selectedPiece?.id === piece?.id;
            const moveHighlight = getMoveTypeAt(x, y);
            const isHighlighted = moveHighlight !== null;

            return (
              <div
                id={`cell-${x}-${y}`}
                key={`${y}-${x}`}
                onClick={() => !isAITurn && onCellClick(x, y)}
                className={`relative flex items-center justify-center bg-[#121212] rounded-md transition-all duration-200 select-none cursor-pointer group active:scale-95 shadow-[inset_0_1px_5px_rgba(0,0,0,0.6)] ${
                  isHighlighted 
                    ? moveHighlight === 'capture'
                      ? 'bg-red-500/10 ring-1 ring-red-500/60 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse'
                      : 'bg-gold/10 ring-1 ring-gold/60 shadow-[0_0_15px_rgba(212,175,55,0.4)] animate-pulse'
                    : 'hover:bg-lacquer/50'
                }`}
              >
                {/* Empty cell indicators when highlighting */}
                {isHighlighted && moveHighlight === 'move' && (
                  <div className="absolute w-2.5 h-2.5 bg-gold rounded-full shadow-[0_0_10px_#D4AF37] animate-ping opacity-75" />
                )}

                {/* Piece Rendering */}
                {piece ? (
                  <div 
                    id={`piece-${piece.id}`}
                    style={{ perspective: '800px' }}
                    className="w-[88%] h-[88%] relative cursor-pointer"
                  >
                    {/* Inner spinning card wrapper */}
                    <div 
                      className={`w-full h-full duration-500 transform-3d transition-transform relative ${
                        piece.isFlipped ? 'rotate-y-180' : ''
                      }`}
                    >
                      {/* Face-Down (Sophisticated dark wooden block back) */}
                      <div className="absolute inset-0 backface-hidden flex items-center justify-center bg-gradient-to-br from-[#4A3B2A] to-[#2A241D] border-2 border-lacquer rounded-full shadow-lg hover:border-gold/50 active:scale-90 transition-all">
                        <div className="w-[82%] h-[82%] rounded-full border border-dashed border-gold/15 flex items-center justify-center">
                          <div className="w-[70%] h-[70%] rounded-full border border-gold/5 flex items-center justify-center">
                            <span className="text-[10px] text-antique/60 font-serif font-black tracking-widest">楚</span>
                          </div>
                        </div>
                      </div>

                      {/* Face-Up (Sophisticated lacquered calligraphy token) */}
                      <div className={`absolute inset-0 backface-hidden rotate-y-180 flex items-center justify-center bg-[#121212] border-2 rounded-full shadow-md ${
                        piece.color === 'red' 
                          ? 'border-[#8B0000] shadow-[0_4px_12px_rgba(139,0,0,0.3)]' 
                          : 'border-gold shadow-[0_4px_12px_rgba(212,175,55,0.3)]'
                      } ${
                        isSelected 
                          ? piece.color === 'red'
                            ? 'ring-2 ring-offset-1 ring-offset-[#0F0F0F] ring-[#FF4444] scale-105'
                            : 'ring-2 ring-offset-1 ring-offset-[#0F0F0F] ring-gold scale-105'
                          : ''
                      }`}>
                        
                        {/* Calligraphy Inner Ring */}
                        <div className={`w-[85%] h-[85%] rounded-full border border-dashed flex items-center justify-center ${
                          piece.color === 'red' ? 'border-[#8B0000]/40' : 'border-gold/30'
                        }`}>
                          
                          {/* Inner circle body */}
                          <div className="flex flex-col items-center justify-center">
                            <span className={`text-xl sm:text-2xl font-black font-serif leading-none tracking-tight select-none transition-transform ${
                              piece.color === 'red' ? 'text-[#FF4444]' : 'text-[#D4AF37]'
                            }`}>
                              {piece.name}
                            </span>
                            {/* Small ranking indicator */}
                            <span className={`text-[7px] font-mono leading-none mt-0.5 opacity-55 ${
                              piece.color === 'red' ? 'text-[#FF4444]/70' : 'text-gold/70'
                            }`}>
                              {piece.rank}★
                            </span>
                          </div>

                        </div>
                      </div>

                    </div>
                  </div>
                ) : (
                  // Fully empty grid slot plus marker representation
                  <div className="w-1.5 h-1.5 rounded-full bg-bronze/40" />
                )}

                {/* Target overlay indicator for jump captures or regular takes */}
                {isHighlighted && moveHighlight === 'capture' && (
                  <div className="absolute inset-0 border border-red-500/80 rounded-md flex items-center justify-center pointer-events-none animate-pulse">
                    <div className="w-1 h-3.5 bg-red-500/80 absolute transform" />
                    <div className="w-3.5 h-1 bg-red-500/80 absolute transform" />
                    <div className="w-2.5 h-2.5 border border-red-500 rounded-full animate-ping" />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Interactive Helper Indicator banner at the bottom */}
      <div className="mt-4 flex flex-col items-center gap-1 text-center py-1 rounded-xl w-full">
        <div className="flex items-center gap-2 text-xs text-antique/60 font-serif">
          <Sparkles className="w-3.5 h-3.5 text-gold" />
          <span className="tracking-wide">點擊暗棋翻子 · 發掘博弈先機</span>
        </div>
        {selectedPiece && (
          <div className="text-[11px] text-gold px-3.5 py-1 bg-gold/5 rounded-full border border-bronze font-serif tracking-wide mt-1.5 animate-fade-in">
            已選定古篆 <strong>{selectedPiece.color === 'red' ? '紅' : '黑'}[{selectedPiece.name}]</strong> : 相鄰空位可著子，或躍過炮台狙擊敵方
          </div>
        )}
      </div>
    </div>
  );
};
