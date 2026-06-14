/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { X, HelpCircle, Zap } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs font-serif text-[#E0D8CC]">
      <div className="relative w-full max-w-2xl bg-[#0F0F0F] border border-[#332A1E] rounded-sm shadow-[0_0_50px_rgba(0,0,0,0.9)] flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#332A1E]">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-lg font-bold tracking-[0.1em] text-[#D4AF37] uppercase">象棋暗棋（半棋）古法規則</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-[#1A1A1A] rounded-sm text-[#E0D8CC]/50 hover:text-[#D4AF37] transition-colors hover:cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm leading-relaxed">
          
          {/* Intro Section */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#D4AF37] tracking-wider text-base">基本概念</h3>
            <p className="text-[#E0D8CC]/80">
              暗棋（半棋）使用中國象棋棋盤的一半（<strong className="text-[#D4AF37]">4x8 共 32 格</strong>）與全部 <strong className="text-[#D4AF37]">32 顆棋子</strong>。
              遊戲開始時，所有棋子洗牌後隨機面朝下排列。玩家輪流翻開棋子或移動己方棋子。
            </p>
            <div className="bg-[#121212] p-4 rounded-sm border border-[#332A1E] flex gap-2.5 items-start mt-2">
              <Zap className="w-4 h-4 text-[#D4AF37] mt-1 flex-shrink-0" />
              <p className="text-xs text-[#E0D8CC]/70">
                <span className="font-bold text-[#D4AF37]">陣營判定：</span>
                遊戲開始時不指定陣營（紅或黑）。由<strong className="text-[#D4AF37]">第一個翻開棋子的人</strong>所翻出的棋子顏色，決定其本局代表的陣營顏色，另一方自動成為另一色。
              </p>
            </div>
          </section>

          {/* Core Mechanics */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#D4AF37] tracking-wider text-base">基本操作</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-[#E0D8CC]/85">
              <li><strong>翻子（揭棋）：</strong>點擊面朝下的棋子將其翻開，不可移動。任何玩家可翻開任意格子上的暗棋。</li>
              <li><strong>一般移動：</strong>點擊自己已翻開的棋子，移動至上下左右相鄰的<strong className="text-[#D4AF37] font-bold">空位</strong>一步。</li>
              <li><strong>常規吃子：</strong>點擊己方棋子，移動至相鄰的 enemy（敵方）已翻開棋子上，前提是符合下面大小限制。</li>
            </ul>
          </section>

          {/* Ranks & Capture Logic */}
          <section className="space-y-3">
            <h3 className="font-bold text-[#D4AF37] tracking-wider text-base">吃子階級（大吃小）</h3>
            <p className="text-[#E0D8CC]/80">非炮兵車種，僅能向「相鄰一格」進行吃子，大小規則如下：</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#121212] p-4 rounded-sm border border-[#332A1E] space-y-3">
                <h4 className="text-[10px] font-bold text-[#D4AF37] tracking-wider uppercase">強弱層級表 (階級高至低)</h4>
                <div className="space-y-1.5 font-mono text-xs text-[#E0D8CC]/80">
                  <div className="flex justify-between items-center bg-[#1A1A1A] px-2 py-1 rounded-sm border border-[#332A1E]/20">
                    <span className="font-serif">1. 將 / 帥 (7級)</span>
                    <span className="text-[#E0D8CC]/50 text-[10px]">吃 士 象 車 馬 炮 (不吃卒)</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#1A1A1A] px-2 py-1 rounded-sm border border-[#332A1E]/20">
                    <span className="font-serif">2. 士 / 仕 (6級)</span>
                    <span className="text-[#E0D8CC]/50 text-[10px]">吃 士 象 車 馬 炮 卒</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#1A1A1A] px-2 py-1 rounded-sm border border-[#332A1E]/20">
                    <span className="font-serif">3. 象 / 相 (5級)</span>
                    <span className="text-[#E0D8CC]/50 text-[10px]">吃 象 車 馬 炮 卒</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#1A1A1A] px-2 py-1 rounded-sm border border-[#332A1E]/20">
                    <span className="font-serif">4. 車 / 俥 (4級)</span>
                    <span className="text-[#E0D8CC]/50 text-[10px]">吃 車 馬 炮 卒</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#1A1A1A] px-2 py-1 rounded-sm border border-[#332A1E]/20">
                    <span className="font-serif">5. 馬 / 傌 (3級)</span>
                    <span className="text-[#E0D8CC]/50 text-[10px]">吃 馬 炮 卒</span>
                  </div>
                  <div className="flex justify-between items-center bg-[#1C160E] px-2 py-1 rounded-sm border border-[#D4AF37]/20">
                    <span className="font-bold text-[#D4AF37] font-serif">6. 卒 / 兵 (1級)</span>
                    <span className="text-[#D4AF37]/80 font-semibold text-[10px]">僅吃 將/帥 與 卒/兵</span>
                  </div>
                </div>
              </div>

              {/* Special pieces */}
              <div className="space-y-3">
                <div className="bg-[#121212] p-4 rounded-sm border border-[#332A1E] space-y-1.5">
                  <span className="inline-block px-2 py-0.5 bg-[#D4AF37]/10 text-[#D4AF37] rounded-sm text-xs font-bold font-mono">
                    特別規則 1：砲 / 包 (炮)
                  </span>
                  <p className="text-xs text-[#E0D8CC]/70">
                    <strong>移動：</strong>無吃子時，只能沿相鄰格子移動一格。<br/>
                    <strong>吃保持：</strong>吃子時，必須在同一直線（行或列）上，且中間<strong className="text-[#D4AF37] font-bold">恰好橫隔一個棋子</strong>（不管是哪方的棋、翻開或未翻開，簡稱「炮台」），即可飛過該棋子吃掉任何階級的敵棋。炮不能吃鄰近無砲台的敵子。
                  </p>
                </div>

                <div className="bg-[#121212] p-4 rounded-sm border border-[#332A1E] space-y-1.5">
                  <span className="inline-block px-2 py-0.5 bg-red-500/10 text-[#FF4444] rounded-sm text-xs font-bold font-mono">
                    特別規則 2：卒 / 兵 剋 將 / 帥
                  </span>
                  <p className="text-xs text-[#E0D8CC]/70">
                    最弱的兵（1級）與最強的將（7級）存在相剋關係。<strong>兵（卒）可以吃將（帥）</strong>；但相反地，將（帥）絕對不能吃相鄰的兵（卒）。
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Checkmate & Tie conditions */}
          <section className="space-y-2">
            <h3 className="font-bold text-[#D4AF37] tracking-wider text-base">勝負與和局判定</h3>
            <ul className="list-disc pl-5 space-y-1 text-[#E0D8CC]/85">
              <li><strong>消滅獲勝：</strong>吃光對手所有的棋子，即獲得勝利。</li>
              <li><strong>困斃獲勝：</strong>若輪到對手行動時，對手已無子可動亦無暗棋可翻，對手輸掉本局。</li>
              <li><strong>和氣求和：</strong>為防止局勢陷入死循環（例如雙方互相追逐或防守），<strong className="text-[#D4AF37]">連續 60 步</strong>沒有進行「翻棋」或「吃子」，將自動判定為和局。</li>
            </ul>
          </section>

        </div>

        {/* Footer */}
        <div className="flex justify-end p-5 border-t border-[#332A1E] bg-[#0A0A0A] rounded-b-sm">
          <button
            onClick={onClose}
            className="px-6 py-2.5 hover:cursor-pointer bg-[#D4AF37] text-black font-bold rounded-sm shadow-md hover:bg-gold-hover tracking-[0.2em] font-serif uppercase text-xs transition-colors duration-150"
          >
            知道了，洗牌著子！
          </button>
        </div>
      </div>
    </div>
  );
};
