/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Piece, ChessColor, GameMode, Difficulty, GameStatus, MoveRecord } from './types';
import { initializeBoard, checkGameStatus, isValidMove } from './utils/gameRules';
import { selectAIAction } from './utils/ai';
import { audio } from './utils/audio';
import { ChessBoard } from './components/ChessBoard';
import { HistoryPanel } from './components/HistoryPanel';
import { RulesModal } from './components/RulesModal';
import { 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  Bot, 
  Users, 
  FileText, 
  CornerUpLeft, 
  Sparkles, 
  Flag,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  Award
} from 'lucide-react';

interface UndoState {
  board: (Piece | null)[][];
  turn: ChessColor;
  assignedColors: {
    player1: ChessColor | null;
    player2: ChessColor | null;
  };
  noCaptureStepsCount: number;
  history: MoveRecord[];
  status: GameStatus;
}

export default function App() {
  // --- States ---
  const [board, setBoard] = useState<(Piece | null)[][]>(() => initializeBoard());
  const [turn, setTurn] = useState<ChessColor>('red'); // Red usually starts
  const [status, setStatus] = useState<GameStatus>('playing');
  const [mode, setMode] = useState<GameMode>('vs-ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  
  const [assignedColors, setAssignedColors] = useState<{
    player1: ChessColor | null; // Player who took the first turn (usually 'red' based on flipped piece)
    player2: ChessColor | null;
  }>({ player1: null, player2: null });

  const [aiColor, setAIColor] = useState<ChessColor | null>(null);
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const [noCaptureStepsCount, setNoCaptureStepsCount] = useState<number>(0);
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isAIThinking, setIsAIThinking] = useState<boolean>(false);

  // Undo stack
  const [undoStack, setUndoStack] = useState<UndoState[]>([]);

  // Show welcome dialog on first visit, can be closed of course
  const [showWelcome, setShowWelcome] = useState<boolean>(true);

  // --- Effects ---
  
  // Mute synchronizer
  useEffect(() => {
    setIsMuted(audio.getMutedState());
  }, []);

  // AI play coordinator
  useEffect(() => {
    if (status !== 'playing') return;
    if (mode === 'vs-ai' && turn === aiColor && aiColor !== null) {
      setIsAIThinking(true);
      const timer = setTimeout(() => {
        executeAIMove();
      }, 750); // Small natural thinking delay
      return () => clearTimeout(timer);
    }
  }, [turn, aiColor, mode, status]);

  // Audio victory/draw effect trigger
  useEffect(() => {
    if (status === 'red-win' || status === 'black-win') {
      audio.playVictory();
    } else if (status === 'drawn') {
      audio.playDraw();
    }
  }, [status]);


  // --- Helper Functions ---

  const toggleMute = () => {
    const nextMute = audio.toggleMute();
    setIsMuted(nextMute);
  };

  const pushToUndoStack = (
    currentBoard: (Piece | null)[][],
    currentTurn: ChessColor,
    currentColors: typeof assignedColors,
    currentSteps: number,
    currentHistory: MoveRecord[],
    currentStatus: GameStatus
  ) => {
    // Clone board state deeply
    const clonedBoard = currentBoard.map(row => 
      row.map(p => p ? { ...p } : null)
    );
    const state: UndoState = {
      board: clonedBoard,
      turn: currentTurn,
      assignedColors: { ...currentColors },
      noCaptureStepsCount: currentSteps,
      history: [...currentHistory],
      status: currentStatus,
    };
    setUndoStack(prev => [...prev.slice(-19), state]); // Cap at 20 undo steps
  };

  const handleRestart = () => {
    const newBoard = initializeBoard();
    setBoard(newBoard);
    setTurn('red');
    setStatus('playing');
    setAssignedColors({ player1: null, player2: null });
    setAIColor(null);
    setSelectedPiece(null);
    setNoCaptureStepsCount(0);
    setHistory([]);
    setUndoStack([]);
    setIsAIThinking(false);
    audio.playMove();
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || isAIThinking) return;

    const targetIndex = mode === 'vs-ai' ? undoStack.length - 2 : undoStack.length - 1;
    if (targetIndex < 0) {
      // If we only possess one undo step in AI mode, rollback that one and reset AI states safely
      const finalState = undoStack[0];
      setBoard(finalState.board);
      setTurn(finalState.turn);
      setAssignedColors(finalState.assignedColors);
      setNoCaptureStepsCount(finalState.noCaptureStepsCount);
      setHistory(finalState.history);
      setStatus(finalState.status);
      setUndoStack([]);
      setSelectedPiece(null);
      // Recalculate AI color
      if (mode === 'vs-ai') {
        if (finalState.assignedColors.player1 === null) {
          setAIColor(null);
        } else {
          // If first turned piece player is human
          setAIColor(finalState.assignedColors.player1 === 'red' ? 'black' : 'red');
        }
      }
      audio.playMove();
      return;
    }

    const stateToRestore = undoStack[targetIndex];
    setBoard(stateToRestore.board);
    setTurn(stateToRestore.turn);
    setAssignedColors(stateToRestore.assignedColors);
    setNoCaptureStepsCount(stateToRestore.noCaptureStepsCount);
    setHistory(stateToRestore.history);
    setStatus(stateToRestore.status);
    setUndoStack(prev => prev.slice(0, targetIndex));
    setSelectedPiece(null);

    // Re-verify AI color alignment
    if (mode === 'vs-ai') {
      if (stateToRestore.assignedColors.player1 === null) {
        setAIColor(null);
      } else {
        setAIColor(stateToRestore.assignedColors.player1 === 'red' ? 'black' : 'red');
      }
    }

    audio.playMove();
  };

  const handleResign = () => {
    if (status !== 'playing') return;
    pushToUndoStack(board, turn, assignedColors, noCaptureStepsCount, history, status);
    
    if (mode === 'vs-ai') {
      // AI wins since human resigned
      setStatus(aiColor === 'red' ? 'red-win' : 'black-win');
    } else {
      // Active turn player resigns, so opponent wins
      setStatus(turn === 'red' ? 'black-win' : 'red-win');
    }
  };

  // --- Core Game Actions ---

  const handleCellClick = (x: number, y: number) => {
    if (status !== 'playing' || isAIThinking) return;

    const clickedPiece = board[y][x];

    // Case 1: Clicked a face-down piece -> FLIP it!
    if (clickedPiece !== null && !clickedPiece.isFlipped) {
      // Save current board to undo stack before mutation
      pushToUndoStack(board, turn, assignedColors, noCaptureStepsCount, history, status);

      // Create a copy of board
      const nextBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
      const flipped = nextBoard[y][x]!;
      flipped.isFlipped = true;

      let nextColors = { ...assignedColors };
      let newAIColor = aiColor;

      // Color assignment conditional: first piece flipped in the entire game
      const isFirstFlip = assignedColors.player1 === null;
      if (isFirstFlip) {
        // Human player flipped it on Turn. Turn is always 'red' initially.
        // Whoever flipped first gets assigned that piece's color.
        nextColors = {
          player1: flipped.color, // Human
          player2: flipped.color === 'red' ? 'black' : 'red', // Opponent
        };
        
        if (mode === 'vs-ai') {
          newAIColor = flipped.color === 'red' ? 'black' : 'red';
        }
      }

      // Log movement to History
      const logEntry: MoveRecord = {
        id: `flip-${Date.now()}`,
        playerColor: isFirstFlip ? null : turn,
        type: 'flip',
        pieceName: flipped.name,
        pieceColor: flipped.color,
        from: { x, y },
        to: { x, y },
        timestamp: new Date().toLocaleTimeString(),
      };

      const nextHistory = [...history, logEntry];
      const nextTurn: ChessColor = turn === 'red' ? 'black' : 'red';
      const nextNoCaptureCount = 0; // Flipping resets passive move counter

      audio.playFlip();

      // Update states
      setBoard(nextBoard);
      setAssignedColors(nextColors);
      setAIColor(newAIColor);
      setNoCaptureStepsCount(nextNoCaptureCount);
      setHistory(nextHistory);
      setSelectedPiece(null);

      // Verify game state after flip
      const nextStatus = checkGameStatus(nextBoard, nextColors.player1, nextColors.player2, nextTurn, nextNoCaptureCount);
      setStatus(nextStatus);
      setTurn(nextTurn);
      return;
    }

    // Case 2: Clicked a face-up piece belonging to the active player's color -> SELECT it!
    if (clickedPiece !== null && clickedPiece.isFlipped && clickedPiece.color === turn) {
      setSelectedPiece(clickedPiece);
      audio.playMove();
      return;
    }

    // Case 3: We have a selected piece, and we want to move or capture!
    if (selectedPiece !== null) {
      const isValid = isValidMove(selectedPiece, x, y, board);
      
      if (isValid) {
        // Save current board to undo stack before mutation
        pushToUndoStack(board, turn, assignedColors, noCaptureStepsCount, history, status);

        const nextBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
        const targetPiece = nextBoard[y][x];

        // Perform move on board
        const attacker = nextBoard[selectedPiece.y][selectedPiece.x]!;
        nextBoard[selectedPiece.y][selectedPiece.x] = null;
        attacker.x = x;
        attacker.y = y;
        nextBoard[y][x] = attacker;

        // Logging parameters
        let logEntry: MoveRecord;
        let nextNoCaptureCount = noCaptureStepsCount + 1; // Increment by default for simple move

        if (targetPiece) {
          // CAPTURE event
          logEntry = {
            id: `capture-${Date.now()}`,
            playerColor: turn,
            type: 'capture',
            pieceName: attacker.name,
            pieceColor: attacker.color,
            from: { x: selectedPiece.x, y: selectedPiece.y },
            to: { x, y },
            capturedPieceName: targetPiece.name,
            capturedPieceColor: targetPiece.color,
            timestamp: new Date().toLocaleTimeString(),
          };
          nextNoCaptureCount = 0; // Capture resets passive count
          audio.playCapture();
        } else {
          // SIMPLE MOVE event
          logEntry = {
            id: `move-${Date.now()}`,
            playerColor: turn,
            type: 'move',
            pieceName: attacker.name,
            pieceColor: attacker.color,
            from: { x: selectedPiece.x, y: selectedPiece.y },
            to: { x, y },
            timestamp: new Date().toLocaleTimeString(),
          };
          audio.playMove();
        }

        const nextHistory = [...history, logEntry];
        const nextTurn: ChessColor = turn === 'red' ? 'black' : 'red';

        // Update states
        setBoard(nextBoard);
        setNoCaptureStepsCount(nextNoCaptureCount);
        setHistory(nextHistory);
        setSelectedPiece(null);

        // Verify status
        const nextStatus = checkGameStatus(nextBoard, assignedColors.player1, assignedColors.player2, nextTurn, nextNoCaptureCount);
        setStatus(nextStatus);
        setTurn(nextTurn);
      } else {
        // Clicked an invalid coordinate with selected piece -> Deselect
        setSelectedPiece(null);
        audio.playInvalid();
      }
    } else {
      // Just clicked an empty space without selecting any piece
      setSelectedPiece(null);
    }
  };

  // --- AI Execution Loop ---

  const executeAIMove = () => {
    if (aiColor === null || status !== 'playing') {
      setIsAIThinking(false);
      return;
    }

    // Call heuristic planner
    const action = selectAIAction(aiColor, board, difficulty);
    if (!action) {
      // AI cannot act -> Stalemate, opponent wins!
      const winningColor = aiColor === 'red' ? 'black' : 'red';
      setStatus(winningColor === 'red' ? 'red-win' : 'black-win');
      setIsAIThinking(false);
      return;
    }

    // Capture state to undo stack so user can revert AI actions
    pushToUndoStack(board, turn, assignedColors, noCaptureStepsCount, history, status);

    const nextBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
    let nextColors = { ...assignedColors };
    let nextNoCaptureCount = noCaptureStepsCount + 1;
    let logEntry: MoveRecord;

    if (action.type === 'flip' && action.flipPos) {
      const { x, y } = action.flipPos;
      const flipped = nextBoard[y][x]!;
      flipped.isFlipped = true;

      // Color assignment conditional if AI makes the first flip
      const isFirstFlip = assignedColors.player1 === null;
      if (isFirstFlip) {
        nextColors = {
          player1: flipped.color, // Assigned to first flipper
          player2: flipped.color === 'red' ? 'black' : 'red',
        };
      }

      logEntry = {
        id: `ai-flip-${Date.now()}`,
        playerColor: aiColor,
        type: 'flip',
        pieceName: flipped.name,
        pieceColor: flipped.color,
        from: { x, y },
        to: { x, y },
        timestamp: new Date().toLocaleTimeString(),
      };
      nextNoCaptureCount = 0; // Flipping resets passive move counter
      audio.playFlip();

    } else if (action.type === 'move' && action.moveFrom && action.moveTo) {
      const { x: fx, y: fy } = action.moveFrom;
      const { x: tx, y: ty } = action.moveTo;

      const attacker = nextBoard[fy][fx]!;
      const targetPiece = nextBoard[ty][tx];

      nextBoard[fy][fx] = null;
      attacker.x = tx;
      attacker.y = ty;
      nextBoard[ty][tx] = attacker;

      if (targetPiece) {
        logEntry = {
          id: `ai-capture-${Date.now()}`,
          playerColor: aiColor,
          type: 'capture',
          pieceName: attacker.name,
          pieceColor: attacker.color,
          from: { x: fx, y: fy },
          to: { x: tx, y: ty },
          capturedPieceName: targetPiece.name,
          capturedPieceColor: targetPiece.color,
          timestamp: new Date().toLocaleTimeString(),
        };
        nextNoCaptureCount = 0;
        audio.playCapture();
      } else {
        logEntry = {
          id: `ai-move-${Date.now()}`,
          playerColor: aiColor,
          type: 'move',
          pieceName: attacker.name,
          pieceColor: attacker.color,
          from: { x: fx, y: fy },
          to: { x: tx, y: ty },
          timestamp: new Date().toLocaleTimeString(),
        };
        audio.playMove();
      }
    } else {
      setIsAIThinking(false);
      return;
    }

    const nextHistory = [...history, logEntry];
    const nextTurn: ChessColor = turn === 'red' ? 'black' : 'red';

    // Apply outcomes
    setBoard(nextBoard);
    setAssignedColors(nextColors);
    setNoCaptureStepsCount(nextNoCaptureCount);
    setHistory(nextHistory);
    setSelectedPiece(null);

    const nextStatus = checkGameStatus(nextBoard, nextColors.player1, nextColors.player2, nextTurn, nextNoCaptureCount);
    setStatus(nextStatus);
    setTurn(nextTurn);
    setIsAIThinking(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E0D8CC] flex flex-col justify-between font-serif selection:bg-gold/30 selection:text-gold-hover select-none">
      
      {/* Classical header navbar */}
      <header className="h-20 border-b border-[#332A1E] px-4 md:px-12 flex items-center justify-between bg-[#0F0F0F] z-40 relative">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 border-2 border-[#D4AF37] rotate-45 flex items-center justify-center">
            <span className="-rotate-45 font-bold text-[#D4AF37] text-xl">楚</span>
          </div>
          <div>
            <h1 className="text-xl md:text-2xl tracking-[0.2em] font-light text-[#D4AF37] leading-none">
              古篆暗棋 <span className="text-xs opacity-50 ml-2 font-sans tracking-wide">ANQI CLASSIC</span>
            </h1>
            <p className="text-[9px] text-[#E0D8CC]/40 font-mono tracking-widest mt-1">CLASSIC CHINESE STRATEGY & INTUITIVE REVEAL</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Audio Toggle button */}
          <button
            onClick={toggleMute}
            title={isMuted ? '取消靜音' : '開啟靜音'}
            className="p-2.5 hover:cursor-pointer hover:bg-[#151515] text-[#D4AF37]/75 hover:text-[#D4AF37] border border-[#332A1E] transition-colors rounded-sm"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsRulesOpen(true)}
            className="px-4 py-2 hover:cursor-pointer bg-[#0F0F0F] border border-[#D4AF37] text-[#D4AF37] text-xs tracking-widest hover:bg-[#D4AF37] hover:text-black transition-colors rounded-sm hidden sm:flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>古法弈諦</span>
          </button>
        </div>
      </header>

      {/* Main Container Workspace */}
      <main className="max-w-6xl w-full mx-auto p-4 md:p-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 justify-center items-start">
        
        {/* Left Side: Game Mode Picker & Chess Board Layout (Cols: 1 - 8) */}
        <div className="lg:col-span-8 space-y-6 flex flex-col items-center">
          
          {/* Quick Selection Panel */}
          <div className="w-full max-w-[390px] bg-[#121212] border border-[#332A1E] p-4 rounded-sm shadow-xl space-y-4">
            
            {/* Game mode triggers */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setMode('vs-ai');
                  handleRestart();
                }}
                className={`py-2 px-3 rounded-sm flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest transition-all hover:cursor-pointer font-serif uppercase ${
                  mode === 'vs-ai'
                    ? 'bg-[#D4AF37] text-black border border-[#D4AF37] shadow-[0_0_15px_rgba(212,175,55,0.2)]'
                    : 'bg-[#0F0F0F] border border-[#332A1E] text-[#E0D8CC]/60 hover:text-[#E0D8CC] hover:bg-[#151515]'
                }`}
              >
                <Bot className="w-4 h-4" />
                電腦單人
              </button>
              <button
                onClick={() => {
                  setMode('pass-and-play');
                  handleRestart();
                }}
                className={`py-2 px-3 rounded-sm flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest transition-all hover:cursor-pointer font-serif uppercase ${
                  mode === 'pass-and-play'
                    ? 'bg-[#D4AF37] text-black border border-[#D4AF37] shadow-[0_0_15px_rgba(212,175,55,0.2)]'
                    : 'bg-[#0F0F0F] border border-[#332A1E] text-[#E0D8CC]/60 hover:text-[#E0D8CC] hover:bg-[#151515]'
                }`}
              >
                <Users className="w-4 h-4" />
                同屏對決
              </button>
            </div>

            {/* AI Difficulty levels (Only visible in VS AI mode) */}
            {mode === 'vs-ai' && (
              <div className="flex items-center justify-between gap-2 border-t border-[#332A1E] pt-3">
                <span className="text-[10px] font-bold text-[#E0D8CC]/50 uppercase tracking-widest flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                  指引難易 DIFFICULTY
                </span>
                <div className="flex bg-[#0F0F0F] p-0.5 rounded-sm border border-[#332A1E]">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`px-3 py-1 text-[10px] tracking-wider rounded-sm hover:cursor-pointer transition-all ${
                        difficulty === diff
                          ? 'bg-[#1E1912] text-[#D4AF37] font-bold border border-[#D4AF37]/30'
                          : 'text-[#E0D8CC]/40 hover:text-[#D4AF37]'
                      }`}
                    >
                      {diff === 'easy' ? '初級' : diff === 'medium' ? '中級' : '高級'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Chessboard Box */}
          <div className="relative w-full max-w-[390px]">
            {/* AI thinking blocking layer overlay */}
            {isAIThinking && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] z-20 rounded-md flex flex-col items-center justify-center gap-3 border border-[#332A1E]">
                <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-[#D4AF37] font-mono tracking-[0.2em] animate-pulse">
                  AI DECIDING ACTION...
                </span>
              </div>
            )}

            <ChessBoard
              board={board}
              selectedPiece={selectedPiece}
              activeColor={turn}
              assignedColors={assignedColors}
              isAITurn={isAIThinking || (mode === 'vs-ai' && turn === aiColor)}
              onCellClick={handleCellClick}
            />
          </div>

          {/* Toolbar utilities: Undo / Play assistance */}
          <div className="flex items-center gap-3 w-full max-w-[390px] px-1">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0 || isAIThinking}
              className={`flex-1 py-3 rounded-sm border flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest transition-all hover:cursor-pointer uppercase ${
                undoStack.length === 0 || isAIThinking
                  ? 'bg-transparent border-[#1C160E] text-[#E0D8CC]/20 cursor-not-allowed'
                  : 'bg-[#121212] border-[#332A1E] text-[#D4AF37] hover:bg-[#1A1A1A] hover:text-white'
              }`}
            >
              <CornerUpLeft className="w-4 h-4" />
              悔棋 Undo
            </button>
            <button
              onClick={handleResign}
              disabled={status !== 'playing' || isAIThinking}
              className={`flex-1 py-3 rounded-sm border flex items-center justify-center gap-1.5 text-xs font-bold tracking-widest transition-all hover:cursor-pointer uppercase ${
                status !== 'playing' || isAIThinking
                  ? 'bg-transparent border-[#1C160E] text-[#E0D8CC]/20 cursor-not-allowed'
                  : 'bg-[#1C0808]/40 border-[#8B0000]/60 text-red-500 hover:bg-[#8B0000]/20'
              }`}
            >
              <Flag className="w-4 h-4" />
              認輸 Resign
            </button>
          </div>

        </div>

        {/* Right Side: Log History / Capture cemetery stats (Cols: 8 - 12) */}
        <div className="lg:col-span-4 w-full h-full">
          <HistoryPanel
            history={history}
            noCaptureStepsCount={noCaptureStepsCount}
            assignedColors={assignedColors}
            turn={turn}
            status={status}
            onRestart={handleRestart}
            onOpenRules={() => setIsRulesOpen(true)}
          />
        </div>

      </main>

      {/* Cheat-sheet list panel at bottom dashboard */}
      <footer className="w-full border-t border-[#332A1E] bg-[#0A0A0A] px-4 md:px-12 py-8 select-none font-serif text-[#E0D8CC]/60">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold text-[#D4AF37] uppercase tracking-[0.2em] justify-center">
            <Award className="w-4 h-4" />
            <span>吃子相剋速查（常規鄰格吃法）</span>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#0F0F0F] border border-[#332A1E] p-4 rounded-sm space-y-1">
              <div className="text-xs font-bold text-[#D4AF37] font-serif">帥 / 將 (Rank 7)</div>
              <div className="text-[10px] text-[#E0D8CC]/50 leading-relaxed">可擊吃 6, 5, 4, 3, 2 等級敵棋。<br/><span className="text-red-400 font-bold">！兵與卒可相剋反吞帥將</span></div>
            </div>
            <div className="bg-[#0F0F0F] border border-[#332A1E] p-4 rounded-sm space-y-1">
              <div className="text-xs font-bold text-[#D4AF37] font-serif">仕/士, 相/象, 車/馬</div>
              <div className="text-[10px] text-[#E0D8CC]/50 leading-relaxed">僅能吞食同等或更低階級之子，唯仕（士）可制兵。</div>
            </div>
            <div className="bg-[#0F0F0F] border border-[#332A1E] p-4 rounded-sm space-y-1">
              <div className="text-xs font-bold text-[#D4AF37] font-serif">兵 / 卒 (Rank 1)</div>
              <div className="text-[10px] text-[#E0D8CC]/50 leading-relaxed">
                可擊吞最強 <strong className="text-red-400 font-black">帥 / 將 (7)</strong> 與同級兵。其餘強者均不可吃。
              </div>
            </div>
            <div className="bg-[#0F0F0F] border border-[#332A1E] p-4 rounded-sm space-y-1">
              <div className="text-xs font-bold text-[#D4AF37] font-serif">砲 / 包 (Rank 2)</div>
              <div className="text-[10px] text-[#E0D8CC]/50 leading-relaxed">
                行棋暢通無阻！唯攻伐必須<strong className="text-[#D4AF37] font-bold">飛渡一子（炮台）</strong>做媒，通殺所有階級。
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between text-[10px] uppercase tracking-[0.3em] opacity-35 pt-4 border-t border-[#332A1E]/30">
            <span>Server: Tokyo Central // Latency: 24ms</span>
            <span>Tradition Meets Strategy // v1.2.4</span>
            <span>Spectators: Online</span>
          </div>
        </div>
      </footer>

      {/* Match Result Overlay Modal */}
      {status !== 'playing' && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-[4px] flex items-center justify-center p-4 font-serif">
          <div className="bg-[#0F0F0F] border-2 border-[#D4AF37] p-8 rounded-sm max-w-sm w-full text-center space-y-6 shadow-2xl relative overflow-hidden">
            
            {/* Backglow element */}
            <div className="absolute -top-16 -left-16 w-32 h-32 bg-gold/5 rounded-full blur-xl" />

            <div className="w-16 h-16 bg-gradient-to-br from-[#4A3B2A] to-[#2A241D] border border-gold rounded-full mx-auto flex items-center justify-center text-gold font-black text-2xl shadow-xl">
              {status === 'drawn' ? '和' : '勝'}
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-black tracking-widest text-[#D4AF37] uppercase">
                {status === 'drawn' 
                  ? '雙方和局！' 
                  : status.includes('red') 
                    ? '🔴 紅帥獲勝！' 
                    : '🟡 黑將獲勝！'}
              </h3>
              <p className="text-xs text-[#E0D8CC]/70 leading-relaxed px-4">
                {status === 'drawn' 
                  ? '六十回合內雙方並無啟牌與擊殺，古法平手！' 
                  : mode === 'vs-ai'
                    ? ((status.includes('red') && aiColor === 'black') || (status.includes('black') && aiColor === 'red'))
                      ? '閣下弈藝卓絕，成功攻克電腦 AI！ 🎉'
                      : '勝敗乃兵家常事，重整旗鼓必定能反敗為勝！ 💪'
                    : '本局同屏古篆決鬥圓滿落幕！'}
              </p>
            </div>

            <button
              onClick={handleRestart}
              className="w-full py-3 bg-[#D4AF37] text-black font-black hover:bg-gold-hover rounded-sm shadow-lg active:scale-95 transition-all text-xs tracking-[0.2em] uppercase hover:cursor-pointer"
            >
              洗牌重局 Play Again
            </button>
          </div>
        </div>
      )}

      {/* First-time welcome helper modal */}
      {showWelcome && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 font-serif">
          <div className="bg-[#0F0F0F] border border-[#332A1E] p-8 rounded-sm max-w-sm w-full text-center space-y-5 shadow-2xl">
            <h3 className="text-lg font-bold text-[#D4AF37] flex items-center justify-center gap-2 tracking-widest uppercase">
              <Sparkles className="w-4 h-4" />
              古篆象棋 · 暗棋
            </h3>
            <p className="text-xs text-[#E0D8CC]/80 leading-relaxed">
              點擊任意面朝下的茶色暗棋即可翻牌！第一顆翻開的棋子顏色，將指定你在本局的角色陣營（紅或黑）。
            </p>
            <div className="space-y-1.5 text-left bg-[#121212] p-4 rounded-sm border border-[#332A1E] text-[11px] text-[#E0D8CC]/60 font-mono">
              <div className="flex justify-between"><b>🔴 紅方陣容：</b><span>帥 仕 相 俥 傌 炮 兵</span></div>
              <div className="flex justify-between text-[#D4AF37]"><b>🟡 黑方陣容：</b><span>將 士 象 車 馬 包 卒</span></div>
            </div>
            <button
              onClick={() => {
                setShowWelcome(false);
                setIsRulesOpen(true); // Open rules next to guide them perfectly
              }}
              className="w-full py-2.5 bg-[#D4AF37] hover:bg-gold-hover text-black text-xs font-bold tracking-widest uppercase rounded-sm hover:cursor-pointer transition-colors"
            >
              研習古法吃子 ➔
            </button>
          </div>
        </div>
      )}

      {/* Detail Rules Manual Modal */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

    </div>
  );
}
