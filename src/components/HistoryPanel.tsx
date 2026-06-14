/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { MoveRecord, ChessColor } from '../types';
import { Swords, Eye, Trophy, RefreshCw } from 'lucide-react';

interface HistoryPanelProps {
  history: MoveRecord[];
  noCaptureStepsCount: number;
  assignedColors: {
    player1: ChessColor | null;
    player2: ChessColor | null;
  };
  turn: ChessColor;
  status: string;
  onRestart: () => void;
  onOpenRules: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  noCaptureStepsCount,
  assignedColors,
  turn,
  status,
  onRestart,
  onOpenRules,
}) => {
  const logEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when move history updates
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history]);

  // Aggregate captured pieces from historical entries
  const capturedRed: string[] = [];
  const capturedBlack: string[] = [];

  for (const move of history) {
    if (move.type === 'capture' && move.capturedPieceName && move.capturedPieceColor) {
      if (move.capturedPieceColor === 'red') {
        capturedRed.push(move.capturedPieceName);
      } else {
        capturedBlack.push(move.capturedPieceName);
      }
    }
  }

  const getTurnString = () => {
    if (status.includes('win') || status === 'drawn') {
      return '遊戲已結束';
    }
    if (!assignedColors.player1) {
      return '未分陣營（翻開第一子決定）';
    }
    return turn === 'red' ? '紅方回合 (帥/仕/相/俥/傌/炮/兵)' : '黑方回合 (將/士/象/車/馬/包/卒)';
  };

  return (
    <div className="w-full lg:w-80 flex flex-col gap-4 font-serif text-antique">
      {/* Turn & System Info */}
      <div className="bg-[#121212] border border-bronze rounded-lg p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-bronze pb-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37]">對局局勢 STATUS</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-sm font-bold font-mono tracking-wider ${
            status === 'playing' ? 'bg-[#1D1810] text-[#D4AF37] border border-[#D4AF37]/30' : 'bg-[#2B1010] text-[#FF4444] border border-[#FF4444]/30'
          }`}>
            {status === 'playing' ? 'ACTIVE' : status === 'drawn' ? 'DRAW' : 'FINISHED'}
          </span>
        </div>

        {/* Turn indicator banner */}
        <div className={`p-4 rounded-md border flex flex-col items-center justify-center text-center gap-1.5 transition-all duration-300 ${
          status !== 'playing' ? 'bg-[#0F0F0F] border-bronze' :
          turn === 'red' ? 'bg-[#2A0808]/40 border-[#8B0000]/60 text-[#FF4444]' : 'bg-[#1C160E]/50 border-gold/40 text-[#D4AF37]'
        }`}>
          <div className="flex items-center gap-1.5 text-[9px] font-mono font-bold tracking-[0.2em]">
            <span className={`w-2 h-2 rounded-full ${turn === 'red' && status === 'playing' ? 'bg-[#FF4444] animate-pulse shadow-[0_0_8px_#FF4444]' : 'bg-[#D4AF37] animate-pulse shadow-[0_0_8px_#D4AF37]'}`}></span>
            {turn === 'red' ? 'RED PLAYER' : 'BLACK PLAYER'}
          </div>
          <div className="text-sm font-bold tracking-wide">
            {getTurnString()}
          </div>
        </div>

        {/* Draw Countdown (60 passive moves rule) */}
        <div className="space-y-1.5 bg-[#0F0F0F] p-3 rounded-md border border-bronze">
          <div className="flex justify-between text-[9px] font-mono text-antique/50 tracking-wider">
            <span>無吃子/翻子和牌計步 (UP TO 60)</span>
            <span className="font-bold text-[#D4AF37]">{noCaptureStepsCount}/60</span>
          </div>
          <div className="w-full bg-[#1F1912] h-1.5 rounded-full overflow-hidden border border-bronze/30">
            <div 
              className={`h-full transition-all duration-300 ${
                noCaptureStepsCount > 45 ? 'bg-[#FF4444]' : 'bg-[#D4AF37]'
              }`}
              style={{ width: `${Math.min(100, (noCaptureStepsCount / 60) * 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Captured / Dead Lists */}
      <div className="bg-[#121212] border border-bronze rounded-lg p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-1.5 border-b border-bronze pb-2">
          <Trophy className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-xs font-bold tracking-widest text-[#D4AF37]">已捕獲戰果 CEMETERY</h3>
        </div>

        <div className="space-y-4">
          {/* Black pieces captured (Red side's score) */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-bold tracking-wider text-[#FF4444]">
              <span>🔴 紅方吃掉的黑棋 ({capturedBlack.length}/16)</span>
            </div>
            <div className="flex flex-wrap gap-1.5 bg-[#0F0F0F] p-2.5 rounded-md min-h-[44px] border border-bronze">
              {capturedBlack.length === 0 ? (
                <span className="text-[10px] text-antique/30 self-center font-mono">NO CAPTURES</span>
              ) : (
                capturedBlack.map((name, i) => (
                  <span key={i} className="inline-flex items-center justify-center w-7 h-7 bg-[#121212] border border-gold/30 text-[#D4AF37] text-xs font-bold rounded-full select-none shadow-md">
                    {name}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Red pieces captured (Black side's score) */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] font-bold tracking-wider text-[#D4AF37]">
              <span>🟢 黑方吃掉的紅棋 ({capturedRed.length}/16)</span>
            </div>
            <div className="flex flex-wrap gap-1.5 bg-[#0F0F0F] p-2.5 rounded-md min-h-[44px] border border-bronze">
              {capturedRed.length === 0 ? (
                <span className="text-[10px] text-antique/30 self-center font-mono">NO CAPTURES</span>
              ) : (
                capturedRed.map((name, i) => (
                  <span key={i} className="inline-flex items-center justify-center w-7 h-7 bg-[#121212] border border-[#8B0000]/60 text-[#FF4444] text-xs font-bold rounded-full select-none shadow-md">
                     {name}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Historical Move Logs List */}
      <div className="flex-1 bg-[#121212] border border-bronze rounded-lg p-5 shadow-xl flex flex-col min-h-[160px] max-h-[300px] lg:max-h-[320px]">
        <div className="flex items-center gap-1.5 border-b border-bronze pb-2 mb-2">
          <Swords className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-xs font-bold tracking-widest text-[#D4AF37]">古法弈錄 HISTORY</h3>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[10px]">
          {history.length === 0 ? (
            <div className="h-full flex items-center justify-center text-antique/30 text-center py-6">
              翻棋或移動後將在此處顯示對局記錄
            </div>
          ) : (
            history.map((record, index) => {
              const rowNum = index + 1;
              const isRed = record.pieceColor === 'red';
              const textClass = isRed ? 'text-[#FF4444]' : 'text-[#D4AF37]';
              
              return (
                <div key={record.id} className="flex gap-1 py-1 px-1.5 rounded hover:bg-[#0F0F0F] leading-normal border-b border-bronze/10">
                  <span className="text-antique/30 font-bold pr-1">#{rowNum}</span>
                  <div className="flex-1">
                    <span className={`${textClass} font-bold mr-1`}>
                      [{record.pieceColor === 'red' ? '紅' : '黑'}·{record.pieceName}]
                    </span>
                    {record.type === 'flip' && (
                      <span className="text-antique/80">
                        揭示於 ({record.to.x + 1}, {record.to.y + 1})
                      </span>
                    )}
                    {record.type === 'move' && (
                      <span className="text-antique/60">
                        自 ({record.from.x + 1}, {record.from.y + 1}) 移至 ({record.to.x + 1}, {record.to.y + 1})
                      </span>
                    )}
                    {record.type === 'capture' && (
                      <span className="text-[#D4AF37] font-semibold">
                        擊俘 {record.capturedPieceColor === 'red' ? '紅' : '黑'}[{record.capturedPieceName}] 佔 ({record.to.x + 1}, {record.to.y + 1})
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Basic floating control assistance */}
      <div className="flex gap-3">
        <button
          onClick={onOpenRules}
          className="flex-1 py-2.5 rounded-lg bg-[#0F0F0F] border border-bronze text-[#D4AF37] hover:text-gold-hover hover:bg-[#151515] shadow flex items-center justify-center gap-1.5 transition-colors text-[11px] font-bold hover:cursor-pointer uppercase tracking-widest"
        >
          <Eye className="w-3.5 h-3.5" />
          查看古法
        </button>
        <button
          onClick={onRestart}
          className="flex-1 py-2.5 rounded-lg bg-[#D4AF37] text-[#0A0A0A] hover:bg-gold-hover shadow flex items-center justify-center gap-1.5 transition-colors text-[11px] font-bold hover:cursor-pointer uppercase tracking-widest"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          重新洗牌
        </button>
      </div>
    </div>
  );
};
