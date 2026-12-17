import React, { useState, useEffect, useRef, useCallback } from 'react';
import { db, svrTs } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Modal } from '../../components/BasicUI';

const GAME_OPTIONS = [
  { id: 'connect4', name: 'Connect 4', icon: '🟡', desc: 'หยอดเหรียญเรียง 4 แนวตั้ง แนวนอน หรือแนวทแยง' },
  { id: 'checkers', name: 'หมากฮอส', icon: '🔴', desc: 'เดินเฉียง กระโดดกินหมาก และเข้าฮอส' },
  { id: 'snl', name: 'บันไดงู', icon: '🐍', desc: 'ทอยลูกเต๋า 1-6 ขึ้นบันได ลงงู ไปให้ถึงช่อง 100' },
  { id: 'sttt', name: 'Super Tic-Tac-Toe', icon: '✖️', desc: 'กระดานย่อย 9 ช่อง ชนะบล็อกเรียง 3 แนว' },
  { id: 'domino', name: 'โดมิโน', icon: '🁣', desc: 'ต่อแต้มซ้าย-ขวา จั่วไพ่ หรือข้ามตาเมื่อลงไม่ได้' },
  { id: 'chess', name: 'หมากรุก (Chess)', icon: '♟️', desc: 'เดินหมากมาตรฐานบนกระดาน 8x8' }
];

const SNAKES = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
const LADDERS = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };

const checkWinC4 = (b, p) => {
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) {
      if (b[r][c] !== p) continue;
      if (c + 3 < 7 && b[r][c + 1] === p && b[r][c + 2] === p && b[r][c + 3] === p) return true;
      if (r + 3 < 6 && b[r + 1][c] === p && b[r + 2][c] === p && b[r + 3][c] === p) return true;
      if (c + 3 < 7 && r + 3 < 6 && b[r + 1][c + 1] === p && b[r + 2][c + 2] === p && b[r + 3][c + 3] === p) return true;
      if (c - 3 >= 0 && r + 3 < 6 && b[r + 1][c - 1] === p && b[r + 2][c - 2] === p && b[r + 3][c - 3] === p) return true;
    }
  }
  return false;
};

const checkWin3x3 = (b, p) => {
  const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  return lines.some((l) => b[l[0]] === p && b[l[1]] === p && b[l[2]] === p);
};

const createInitialSimState = (gameType) => {
  if (gameType === 'connect4') {
    return {
      board: Array.from({ length: 6 }, () => Array(7).fill(0)),
      turn: 1,
      status: 'playing',
      winner: null,
      moveCount: 0,
      log: ['เริ่มเกม Connect 4']
    };
  }
  if (gameType === 'checkers') {
    const board = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (__, c) => {
        if ((r + c) % 2 !== 1) return null;
        if (r < 3) return { p: 2, k: false };
        if (r > 4) return { p: 1, k: false };
        return null;
      })
    );
    return {
      board,
      turn: 1,
      status: 'playing',
      winner: null,
      moveCount: 0,
      log: ['เริ่มเกมหมากฮอส (ฝั่ง 1 แดง / ฝั่ง 2 เทา)']
    };
  }
  if (gameType === 'snl') {
    return {
      pos: { 1: 1, 2: 1 },
      turn: 1,
      lastRoll: null,
      status: 'playing',
      winner: null,
      moveCount: 0,
      log: ['เริ่มเกมบันไดงู (เป้าหมายช่อง 100)']
    };
  }
  if (gameType === 'sttt') {
    return {
      board: Array.from({ length: 9 }, () => Array(9).fill(0)),
      wonBoards: Array(9).fill(0),
      activeBoard: -1,
      turn: 1,
      status: 'playing',
      winner: null,
      moveCount: 0,
      log: ['เริ่มเกม Super Tic-Tac-Toe (ผู้เล่น 1 = O, ผู้เล่น 2 = X)']
    };
  }
  if (gameType === 'domino') {
    const all = [];
    for (let i = 0; i <= 6; i++) for (let j = i; j <= 6; j++) all.push({ l: i, r: j });
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return {
      p1Hand: all.slice(0, 7),
      p2Hand: all.slice(7, 14),
      boardPieces: [all[14]],
      deck: all.slice(15),
      turn: 1,
      passCount: 0,
      status: 'playing',
      winner: null,
      moveCount: 0,
      log: [`เริ่มเกมโดมิโน (วางใบแรก [${all[14].l}|${all[14].r}])`]
    };
  }
  return {
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    turn: 1,
    status: 'playing',
    winner: null,
    moveCount: 0,
    log: ['เริ่มเกมหมากรุก (ใช้เอนจิน Chess.js หากพร้อมใช้งาน)']
  };
};

// คำนวณตาเดินของบอตสำหรับแต่ละเกม
const computeBotMove = (gameType, state, actorSeat) => {
  if (!state || state.status !== 'playing') return null;

  if (gameType === 'connect4') {
    const validCols = [];
    for (let c = 0; c < 7; c++) {
      if (state.board[0][c] === 0) validCols.push(c);
    }
    if (!validCols.length) return { type: 'draw' };

    // 1. เช็กว่าลงคอลัมน์ไหนแล้วชนะทันที
    for (const c of validCols) {
      const copy = state.board.map((r) => [...r]);
      for (let r = 5; r >= 0; r--) {
        if (copy[r][c] === 0) { copy[r][c] = actorSeat; break; }
      }
      if (checkWinC4(copy, actorSeat)) return { type: 'drop', col: c, reason: 'ปิดเกมชนะ!' };
    }

    // 2. เช็กว่าต้องกันคู่แข่งชนะตาถัดไปไหม
    const opp = actorSeat === 1 ? 2 : 1;
    for (const c of validCols) {
      const copy = state.board.map((r) => [...r]);
      for (let r = 5; r >= 0; r--) {
        if (copy[r][c] === 0) { copy[r][c] = opp; break; }
      }
      if (checkWinC4(copy, opp)) return { type: 'drop', col: c, reason: 'กันคู่แข่งชนะ' };
    }

    // 3. เน้นกลางกระดานถ้าว่าง
    if (validCols.includes(3) && Math.random() < 0.6) {
      return { type: 'drop', col: 3, reason: 'ยึดกลางกระดาน' };
    }
    return { type: 'drop', col: validCols[Math.floor(Math.random() * validCols.length)], reason: 'เดินเชิงตำแหน่ง' };
  }

  if (gameType === 'checkers') {
    const moves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = state.board[r][c];
        if (!piece || piece.p !== actorSeat) continue;
        const dirs = piece.k
          ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
          : actorSeat === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
        dirs.forEach(([dr, dc]) => {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            if (!state.board[nr][nc]) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, cap: null });
            } else if (state.board[nr][nc].p !== actorSeat) {
              const nnr = nr + dr;
              const nnc = nc + dc;
              if (nnr >= 0 && nnr < 8 && nnc >= 0 && nnc < 8 && !state.board[nnr][nnc]) {
                moves.push({ from: { r, c }, to: { r: nnr, c: nnc }, cap: { r: nr, c: nc } });
              }
            }
          }
        });
      }
    }
    const caps = moves.filter((m) => m.cap);
    const pool = caps.length > 0 ? caps : moves;
    if (!pool.length) return { type: 'no_move', loserSeat: actorSeat };
    return { type: 'move', move: pool[Math.floor(Math.random() * pool.length)] };
  }

  if (gameType === 'snl') {
    const roll = Math.floor(Math.random() * 6) + 1;
    let nextPos = (state.pos?.[actorSeat] || 1) + roll;
    let note = `ทอยได้ ${roll}`;
    if (nextPos > 100) {
      nextPos = 100 - (nextPos - 100);
      note += ` เด้งกลับจาก 100 -> ${nextPos}`;
    }
    if (LADDERS[nextPos]) {
      note += ` 🪜 ขึ้นบันไดไป ${LADDERS[nextPos]}`;
      nextPos = LADDERS[nextPos];
    } else if (SNAKES[nextPos]) {
      note += ` 🐍 โดนงูกัดลงไป ${SNAKES[nextPos]}`;
      nextPos = SNAKES[nextPos];
    } else {
      note += ` -> ช่อง ${nextPos}`;
    }
    return { type: 'roll', roll, nextPos, note };
  }

  if (gameType === 'sttt') {
    const candidates = [];
    const targetBoards = state.activeBoard !== -1 && state.wonBoards[state.activeBoard] === 0
      ? [state.activeBoard]
      : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => state.wonBoards[i] === 0);

    targetBoards.forEach((bIdx) => {
      for (let cIdx = 0; cIdx < 9; cIdx++) {
        if (state.board[bIdx][cIdx] === 0) candidates.push({ bIdx, cIdx });
      }
    });
    if (!candidates.length) return { type: 'draw' };
    return { type: 'place', ...candidates[Math.floor(Math.random() * candidates.length)] };
  }

  if (gameType === 'domino') {
    const hand = actorSeat === 1 ? state.p1Hand : state.p2Hand;
    const leftEnd = state.boardPieces[0]?.l;
    const rightEnd = state.boardPieces[state.boardPieces.length - 1]?.r;
    for (let i = 0; i < hand.length; i++) {
      const d = hand[i];
      if (d.l === leftEnd || d.r === leftEnd) return { type: 'play', idx: i, side: 'left', tile: d };
      if (d.l === rightEnd || d.r === rightEnd) return { type: 'play', idx: i, side: 'right', tile: d };
    }
    if (state.deck.length > 0) return { type: 'draw' };
    return { type: 'pass' };
  }

  if (gameType === 'chess' && typeof window !== 'undefined' && window.Chess) {
    const engine = new window.Chess(state.fen);
    const legal = engine.moves({ verbose: true });
    if (!legal.length) {
      return { type: 'chess_end', winnerSeat: engine.in_checkmate() ? (actorSeat === 1 ? 2 : 1) : 'draw' };
    }
    const chosen = legal[Math.floor(Math.random() * legal.length)];
    engine.move(chosen);
    return {
      type: 'chess_move',
      fen: engine.fen(),
      san: chosen.san,
      gameOver: engine.game_over(),
      isDraw: engine.in_draw()
    };
  }

  return null;
};

export default function OwnerDmGamesLab({ onClose = null, isModal = false }) {
  const { currentUser, users } = useAuth();

  const [mode, setMode] = useState('bot_vs_bot'); // 'bot_vs_bot' | 'player_vs_bot'
  const [selectedGame, setSelectedGame] = useState('connect4');
  const [playerSeat, setPlayerSeat] = useState(1); // 1 หรือ 2 สำหรับโหมด Player vs Bot
  const [autoRunning, setAutoRunning] = useState(false);
  const [botSpeedMs, setBotSpeedMs] = useState(700);
  const [simState, setSimState] = useState(() => createInitialSimState('connect4'));

  // ส่งผลลัพธ์ / การ์ดเข้า DM จริง
  const [targetUserId, setTargetUserId] = useState('');
  const [sendingDm, setSendingDm] = useState(false);

  const chessRef = useRef(null);

  const resetGame = useCallback((gameId = selectedGame, startAuto = false) => {
    setSelectedGame(gameId);
    setSimState(createInitialSimState(gameId));
    setAutoRunning(startAuto);
  }, [selectedGame]);

  useEffect(() => {
    setSimState(createInitialSimState(selectedGame));
    setAutoRunning(false);
  }, [selectedGame, mode, playerSeat]);

  const appendLog = (prevLog, line) => [line, ...prevLog].slice(0, 20);

  const applyActionToState = useCallback((prev, action, actorSeat) => {
    if (!prev || prev.status !== 'playing' || !action) return prev;
    const nextSeat = actorSeat === 1 ? 2 : 1;
    const actorLabel = mode === 'bot_vs_bot'
      ? `Bot ${actorSeat}`
      : actorSeat === playerSeat ? `คุณ (P${actorSeat})` : `Bot (P${actorSeat})`;

    if (selectedGame === 'connect4' && action.type === 'drop') {
      const board = prev.board.map((r) => [...r]);
      let placedR = -1;
      for (let r = 5; r >= 0; r--) {
        if (board[r][action.col] === 0) { board[r][action.col] = actorSeat; placedR = r; break; }
      }
      if (placedR === -1) return prev;
      const won = checkWinC4(board, actorSeat);
      const full = board[0].every((c) => c !== 0);
      return {
        ...prev,
        board,
        turn: nextSeat,
        moveCount: prev.moveCount + 1,
        status: won || full ? 'ended' : 'playing',
        winner: won ? actorSeat : full ? 'draw' : null,
        log: appendLog(prev.log, `${actorLabel} หยอดคอลัมน์ ${action.col + 1} (${action.reason || 'เดินหมาก'})`)
      };
    }

    if (selectedGame === 'checkers') {
      if (action.type === 'no_move') {
        const winSeat = action.loserSeat === 1 ? 2 : 1;
        return {
          ...prev,
          status: 'ended',
          winner: winSeat,
          log: appendLog(prev.log, `${actorLabel} ไม่มีตาเดิน — ฝั่ง ${winSeat} ชนะ!`)
        };
      }
      if (action.type === 'move') {
        const { from, to, cap } = action.move;
        const board = prev.board.map((r) => [...r]);
        const piece = { ...board[from.r][from.c] };
        board[from.r][from.c] = null;
        if ((actorSeat === 1 && to.r === 0) || (actorSeat === 2 && to.r === 7)) piece.k = true;
        board[to.r][to.c] = piece;
        if (cap) board[cap.r][cap.c] = null;

        const oppSeat = actorSeat === 1 ? 2 : 1;
        let oppPieces = 0;
        board.forEach((row) => row.forEach((cell) => { if (cell && cell.p === oppSeat) oppPieces++; }));

        return {
          ...prev,
          board,
          turn: nextSeat,
          moveCount: prev.moveCount + 1,
          status: oppPieces === 0 ? 'ended' : 'playing',
          winner: oppPieces === 0 ? actorSeat : null,
          log: appendLog(prev.log, `${actorLabel} เดิน (${from.r + 1},${from.c + 1}) -> (${to.r + 1},${to.c + 1})${cap ? ' 💥 กินหมาก!' : ''}`)
        };
      }
    }

    if (selectedGame === 'snl' && action.type === 'roll') {
      const pos = { ...prev.pos, [actorSeat]: action.nextPos };
      const won = action.nextPos === 100;
      return {
        ...prev,
        pos,
        lastRoll: action.roll,
        turn: nextSeat,
        moveCount: prev.moveCount + 1,
        status: won ? 'ended' : 'playing',
        winner: won ? actorSeat : null,
        log: appendLog(prev.log, `${actorLabel} ${action.note}`)
      };
    }

    if (selectedGame === 'sttt') {
      if (action.type === 'draw') {
        return { ...prev, status: 'ended', winner: 'draw', log: appendLog(prev.log, 'ไม่มีช่องว่างแล้ว — เสมอ!') };
      }
      if (action.type === 'place') {
        const { bIdx, cIdx } = action;
        const board = prev.board.map((r) => [...r]);
        board[bIdx][cIdx] = actorSeat;
        const wonBoards = [...prev.wonBoards];
        if (checkWin3x3(board[bIdx], actorSeat)) wonBoards[bIdx] = actorSeat;
        else if (board[bIdx].every((c) => c !== 0)) wonBoards[bIdx] = 3;

        const mainWon = checkWin3x3(wonBoards, actorSeat);
        const allClosed = wonBoards.every((w) => w !== 0);
        let activeBoard = -1;
        if (!mainWon && !allClosed) {
          const open = wonBoards.map((w, i) => (w === 0 ? i : -1)).filter((i) => i !== -1);
          activeBoard = open[Math.floor(Math.random() * open.length)] ?? -1;
        }
        return {
          ...prev,
          board,
          wonBoards,
          activeBoard,
          turn: nextSeat,
          moveCount: prev.moveCount + 1,
          status: mainWon || allClosed ? 'ended' : 'playing',
          winner: mainWon ? actorSeat : allClosed ? 'draw' : null,
          log: appendLog(prev.log, `${actorLabel} ลงบล็อก ${bIdx + 1} ช่อง ${cIdx + 1}`)
        };
      }
    }

    if (selectedGame === 'domino') {
      if (action.type === 'play') {
        const handKey = actorSeat === 1 ? 'p1Hand' : 'p2Hand';
        const hand = [...prev[handKey]];
        hand.splice(action.idx, 1);
        const boardPieces = [...prev.boardPieces];
        const leftEnd = boardPieces[0]?.l;
        const rightEnd = boardPieces[boardPieces.length - 1]?.r;
        const d = action.tile;
        if (action.side === 'left') {
          boardPieces.unshift(d.r === leftEnd ? { l: d.l, r: d.r } : { l: d.r, r: d.l });
        } else {
          boardPieces.push(d.l === rightEnd ? { l: d.l, r: d.r } : { l: d.r, r: d.l });
        }
        const won = hand.length === 0;
        return {
          ...prev,
          [handKey]: hand,
          boardPieces,
          turn: nextSeat,
          passCount: 0,
          moveCount: prev.moveCount + 1,
          status: won ? 'ended' : 'playing',
          winner: won ? actorSeat : null,
          log: appendLog(prev.log, `${actorLabel} ต่อ [${d.l}|${d.r}] ฝั่ง${action.side === 'left' ? 'ซ้าย' : 'ขวา'}`)
        };
      }
      if (action.type === 'draw') {
        const deck = [...prev.deck];
        const drawn = deck.pop();
        const handKey = actorSeat === 1 ? 'p1Hand' : 'p2Hand';
        return {
          ...prev,
          [handKey]: drawn ? [...prev[handKey], drawn] : prev[handKey],
          deck,
          moveCount: prev.moveCount + 1,
          log: appendLog(prev.log, `${actorLabel} จั่วไพ่ 1 ใบ (เหลือในกอง ${deck.length})`)
        };
      }
      if (action.type === 'pass') {
        const passCount = (prev.passCount || 0) + 1;
        const isDraw = passCount >= 2;
        return {
          ...prev,
          turn: nextSeat,
          passCount,
          moveCount: prev.moveCount + 1,
          status: isDraw ? 'ended' : 'playing',
          winner: isDraw ? 'draw' : null,
          log: appendLog(prev.log, `${actorLabel} ข้ามตา (${passCount}/2)`)
        };
      }
    }

    if (selectedGame === 'chess') {
      if (action.type === 'chess_end') {
        return { ...prev, status: 'ended', winner: action.winnerSeat, log: appendLog(prev.log, 'เกมหมากรุกจบลง') };
      }
      if (action.type === 'chess_move') {
        return {
          ...prev,
          fen: action.fen,
          turn: nextSeat,
          moveCount: prev.moveCount + 1,
          status: action.gameOver ? 'ended' : 'playing',
          winner: action.gameOver ? (action.isDraw ? 'draw' : actorSeat) : null,
          log: appendLog(prev.log, `${actorLabel} เดิน ${action.san}`)
        };
      }
    }

    return prev;
  }, [mode, playerSeat, selectedGame]);

  const stepBotOnce = useCallback(() => {
    setSimState((prev) => {
      if (!prev || prev.status !== 'playing') return prev;
      const isBotTurn = mode === 'bot_vs_bot' || prev.turn !== playerSeat;
      if (!isBotTurn) return prev;
      const action = computeBotMove(selectedGame, prev, prev.turn);
      if (!action) return prev;
      return applyActionToState(prev, action, prev.turn);
    });
  }, [applyActionToState, mode, playerSeat, selectedGame]);

  useEffect(() => {
    if (simState.status !== 'playing') {
      setAutoRunning(false);
      return;
    }
    const shouldBotAct = mode === 'bot_vs_bot' ? autoRunning : simState.turn !== playerSeat;
    if (!shouldBotAct) return;
    const delay = mode === 'bot_vs_bot' ? botSpeedMs : 450;
    const timer = setTimeout(stepBotOnce, delay);
    return () => clearTimeout(timer);
  }, [autoRunning, botSpeedMs, mode, playerSeat, simState, stepBotOnce]);

  // การเดินของผู้เล่นในโหมด Player vs Bot
  const handleHumanConnect4Col = (col) => {
    if (mode !== 'player_vs_bot' || simState.status !== 'playing' || simState.turn !== playerSeat) return;
    if (simState.board[0][col] !== 0) return;
    setSimState((prev) => applyActionToState(prev, { type: 'drop', col, reason: 'ผู้เล่นเลือก' }, playerSeat));
  };

  const handleHumanStttCell = (bIdx, cIdx) => {
    if (mode !== 'player_vs_bot' || simState.status !== 'playing' || simState.turn !== playerSeat) return;
    if (simState.activeBoard !== -1 && simState.activeBoard !== bIdx) return;
    if (simState.wonBoards[bIdx] !== 0 || simState.board[bIdx][cIdx] !== 0) return;
    setSimState((prev) => applyActionToState(prev, { type: 'place', bIdx, cIdx }, playerSeat));
  };

  const handleHumanSnlRoll = () => {
    if (mode !== 'player_vs_bot' || simState.status !== 'playing' || simState.turn !== playerSeat) return;
    const roll = Math.floor(Math.random() * 6) + 1;
    let nextPos = (simState.pos?.[playerSeat] || 1) + roll;
    let note = `ทอยได้ ${roll}`;
    if (nextPos > 100) {
      nextPos = 100 - (nextPos - 100);
      note += ` เด้งกลับ -> ${nextPos}`;
    }
    if (LADDERS[nextPos]) {
      note += ` 🪜 ขึ้นบันไดไป ${LADDERS[nextPos]}`;
      nextPos = LADDERS[nextPos];
    } else if (SNAKES[nextPos]) {
      note += ` 🐍 โดนงูกัดลงไป ${SNAKES[nextPos]}`;
      nextPos = SNAKES[nextPos];
    } else {
      note += ` -> ช่อง ${nextPos}`;
    }
    setSimState((prev) => applyActionToState(prev, { type: 'roll', roll, nextPos, note }, playerSeat));
  };

  const handleSendTestInviteToDm = async () => {
    if (!currentUser || !targetUserId || sendingDm) return;
    const gInfo = GAME_OPTIONS.find((g) => g.id === selectedGame);
    const roomKey = 'dm_' + [currentUser.id, targetUserId].sort().join('_');
    setSendingDm(true);
    try {
      const gid = 'lab-cg-' + Date.now();
      await db.collection('bma_chat_games').doc(gid).set({
        id: gid,
        type: selectedGame,
        name: `${gInfo?.name || selectedGame} (Owner Lab)`,
        players: [currentUser.id],
        status: 'waiting',
        gameState: {},
        timerSetting: null,
        rematch: [],
        timestamp: Date.now()
      });
      const mid = 'msg-' + Date.now();
      await db.collection('bma_messages').doc(mid).set({
        id: mid,
        roomKey,
        senderId: currentUser.id,
        receiverId: targetUserId,
        text: `🧪 [Owner Lab] ชวนทดลองเล่นเกม ${gInfo?.name || selectedGame}`,
        isGameInvite: true,
        gameId: gid,
        gameType: selectedGame,
        gameName: gInfo?.name || selectedGame,
        readBy: [currentUser.id],
        isDeleted: false,
        time: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
        serverCreatedAt: svrTs()
      });
      alert('ส่งการ์ดชวนทดลองเล่นเข้า DM เรียบร้อยแล้ว');
    } catch (err) {
      alert(err?.message || 'ไม่สามารถส่งการ์ดเข้า DM ได้');
    } finally {
      setSendingDm(false);
    }
  };

    const renderBoard = () => {
    if (selectedGame === 'connect4') {
      return (
        <div className="bg-blue-800/90 p-3 rounded-2xl border-4 border-blue-950 shadow-xl w-full max-w-[340px] mx-auto">
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }, (__, c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleHumanConnect4Col(c)}
                disabled={mode !== 'player_vs_bot' || simState.status !== 'playing' || simState.turn !== playerSeat}
                className="flex flex-col gap-1.5 group disabled:cursor-default"
              >
                {simState.board.map((row, r) => (
                  <div key={r} className="w-full aspect-square rounded-full bg-[#050811] border-2 border-blue-900 flex items-center justify-center">
                    {row[c] === 1 && <div className="w-[82%] h-[82%] rounded-full bg-red-500 shadow"></div>}
                    {row[c] === 2 && <div className="w-[82%] h-[82%] rounded-full bg-amber-400 shadow"></div>}
                  </div>
                ))}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (selectedGame === 'snl') {
      return (
        <div className="w-full max-w-[340px] mx-auto space-y-3">
          <div className="grid grid-cols-10 gap-0.5 bg-[#0F2547] p-1.5 rounded-xl border border-[#1E3A5F] aspect-square">
            {Array.from({ length: 10 }, (__, rIdx) => {
              const r = 9 - rIdx;
              return Array.from({ length: 10 }, (___, c) => {
                const num = r % 2 === 0 ? r * 10 + c + 1 : r * 10 + (9 - c) + 1;
                const p1Here = simState.pos?.[1] === num;
                const p2Here = simState.pos?.[2] === num;
                return (
                  <div
                    key={num}
                    className={`relative flex items-center justify-center text-[9px] font-mono font-bold rounded-sm ${
                      num === 100
                        ? 'bg-amber-400 text-[#050811]'
                        : LADDERS[num]
                          ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                          : SNAKES[num]
                            ? 'bg-red-950/90 text-red-300 border border-red-500/40'
                            : 'bg-[#050811] text-slate-400'
                    }`}
                  >
                    <span>{num}</span>
                    <div className="absolute -top-1 -right-1 flex gap-0.5">
                      {p1Here && <span className="w-2.5 h-2.5 rounded-full bg-sky-400 border border-white"></span>}
                      {p2Here && <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-white"></span>}
                    </div>
                  </div>
                );
              });
            })}
          </div>
          <div className="flex items-center justify-between bg-[#050811] p-2.5 rounded-xl border border-[#1E3A5F] text-[11px]">
            <div>
              <span className="text-sky-300 font-bold">P1: ช่อง {simState.pos?.[1] || 1}</span>
              <span className="mx-2 text-slate-600">|</span>
              <span className="text-rose-300 font-bold">P2: ช่อง {simState.pos?.[2] || 1}</span>
            </div>
            {mode === 'player_vs_bot' && (
              <button
                type="button"
                onClick={handleHumanSnlRoll}
                disabled={simState.status !== 'playing' || simState.turn !== playerSeat}
                className="btn-w py-1 px-3 text-[11px] disabled:opacity-40"
              >
                🎲 ทอยลูกเต๋า
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selectedGame === 'sttt') {
      return (
        <div className="grid grid-cols-3 gap-2 bg-slate-800 p-2 rounded-2xl border-2 border-slate-700 w-full max-w-[330px] mx-auto">
          {simState.board.map((sub, bIdx) => {
            const wonBy = simState.wonBoards[bIdx];
            const isTarget = simState.activeBoard === -1 || simState.activeBoard === bIdx;
            return (
              <div key={bIdx} className={`relative grid grid-cols-3 gap-0.5 p-1 rounded-xl ${isTarget && wonBy === 0 ? 'bg-amber-400/90' : 'bg-slate-900'}`}>
                {wonBy !== 0 && (
                  <div className="absolute inset-0 bg-black/75 rounded-xl z-10 flex items-center justify-center font-bold text-2xl">
                    {wonBy === 1 ? <span className="text-sky-400">O</span> : wonBy === 2 ? <span className="text-rose-400">X</span> : <span className="text-slate-400">-</span>}
                  </div>
                )}
                {sub.map((cell, cIdx) => (
                  <button
                    key={cIdx}
                    type="button"
                    onClick={() => handleHumanStttCell(bIdx, cIdx)}
                    disabled={mode !== 'player_vs_bot' || simState.status !== 'playing' || simState.turn !== playerSeat}
                    className="aspect-square bg-[#050811] rounded text-xs font-bold flex items-center justify-center"
                  >
                    {cell === 1 && <span className="text-sky-400">O</span>}
                    {cell === 2 && <span className="text-rose-400">X</span>}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      );
    }

    if (selectedGame === 'checkers') {
      return (
        <div className="w-full max-w-[320px] aspect-square shrink-0 mx-auto bg-[#050811] p-1.5 rounded-xl border-4 border-[#1E3A5F] box-border">
          <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
            {simState.board.map((row, r) =>
              row.map((cell, c) => {
                const dark = (r + c) % 2 === 1;
                return (
                  <div
                    key={`${r}-${c}`}
                    style={{ backgroundColor: dark ? '#78350F' : '#FDE68A' }}
                    className="relative w-full h-full aspect-square overflow-hidden flex items-center justify-center select-none"
                  >
                    {cell && (
                      <div
                        className={`w-[72%] h-[72%] shrink-0 rounded-full flex items-center justify-center text-[11px] leading-none font-bold shadow ${
                          cell.p === 1
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-800 text-amber-300 border border-slate-500'
                        }`}
                      >
                        {cell.k ? <span className="leading-none">♚</span> : null}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    if (selectedGame === 'domino') {
      return (
        <div className="w-full max-w-[360px] mx-auto space-y-2.5 bg-[#050811] p-3 rounded-xl border border-[#1E3A5F]">
          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
            <span>P1 เหลือ: {simState.p1Hand?.length || 0} ใบ</span>
            <span>กองจั่ว: {simState.deck?.length || 0} ใบ</span>
            <span>P2 เหลือ: {simState.p2Hand?.length || 0} ใบ</span>
          </div>
          <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-700/50 min-h-[72px] items-center">
            {(simState.boardPieces || []).map((d, i) => (
              <span key={i} className="px-2 py-1 rounded bg-white text-[#050811] font-mono font-bold text-xs shadow">
                {d.l}|{d.r}
              </span>
            ))}
          </div>
        </div>
      );
    }

    if (selectedGame === 'chess') {
      const chessBoard = (() => {
        if (typeof window !== 'undefined' && window.Chess && simState.fen) {
          try {
            const temp = new window.Chess(simState.fen);
            return temp.board();
          } catch {
            return null;
          }
        }
        return null;
      })();

      const pieceSymbols = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };

      return (
        <div className="flex flex-col items-center w-full gap-2">
          {chessBoard ? (
            <div className="border-4 border-slate-700 bg-slate-800 p-1 rounded-lg">
              <div className="grid grid-cols-8 grid-rows-8 w-64 h-64 sm:w-80 sm:h-80">
                {chessBoard.map((row, ri) =>
                  row.map((p, ci) => {
                    const isDark = (ri + ci) % 2 !== 0;
                    const bg = isDark ? '#1E3A5F' : '#60A5FA';
                    return (
                      <div
                        key={`${ri}-${ci}`}
                        style={{ backgroundColor: bg }}
                        className="w-full h-full aspect-square overflow-hidden flex items-center justify-center text-xl sm:text-3xl select-none"
                      >
                        {p && (
                          <span
                            className="leading-none"
                            style={{
                              color: p.color === 'w' ? '#fff' : '#050811',
                              textShadow: p.color === 'b' ? '0 0 2px #fff' : '0 0 2px #000'
                            }}
                          >
                            {pieceSymbols[p.type]}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <div className="w-full max-w-[360px] bg-[#050811] p-4 rounded-xl border border-[#1E3A5F] text-center space-y-2">
              <div className="text-xs font-bold text-amber-300">♟️ Chess Simulation (FEN)</div>
              <div className="text-[10px] font-mono text-slate-300 break-all bg-[#0B1325] p-2 rounded-lg border border-[#1E3A5F]">
                {simState.fen}
              </div>
              <div className="text-[10px] text-slate-400">กำลังรอโหลดเอนจิน Chess.js</div>
            </div>
          )}
          <div className="text-[10px] font-mono text-slate-400 break-all max-w-[360px] text-center">
            FEN: {simState.fen}
          </div>
        </div>
      );
    }

    return null;
  };

  const content = (
    <div className="space-y-4 text-xs">
      {/* โหมดการทดสอบ & เลือกเกม */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#050811] p-3 rounded-xl border border-[#1E3A5F]">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setMode('bot_vs_bot')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all ${mode === 'bot_vs_bot' ? 'bg-amber-400 text-[#050811]' : 'bg-[#0B1325] text-slate-300 border border-[#1E3A5F]'}`}
          >
            🤖 Bot vs Bot (บอตเล่นตอบโต้กัน)
          </button>
          <button
            type="button"
            onClick={() => setMode('player_vs_bot')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all ${mode === 'player_vs_bot' ? 'bg-sky-400 text-[#050811]' : 'bg-[#0B1325] text-slate-300 border border-[#1E3A5F]'}`}
          >
            🎮 Play Test (Player vs Bot)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'bot_vs_bot' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  if (simState.status !== 'playing') resetGame(selectedGame, true);
                  else setAutoRunning((v) => !v);
                }}
                className="btn-w py-1.5 px-3 text-[11px]"
              >
                {autoRunning ? '⏸ หยุดบอตชั่วคราว' : '▶ เริ่มบอตเล่นอัตโนมัติ'}
              </button>
              <button type="button" onClick={stepBotOnce} disabled={simState.status !== 'playing'} className="btn-b py-1.5 px-3 text-[11px] disabled:opacity-40">
                ⏭ เดินทีละตา
              </button>
              <select value={botSpeedMs} onChange={(e) => setBotSpeedMs(Number(e.target.value))} className="inp py-1 px-2 text-[11px] bg-[#0B1325]">
                <option value={1200}>ช้า (1.2s)</option>
                <option value={700}>ปกติ (0.7s)</option>
                <option value={250}>เร็ว (0.25s)</option>
              </select>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-slate-400">ฝั่งคุณ:</span>
              <button type="button" onClick={() => setPlayerSeat(1)} className={`px-2.5 py-1 rounded-lg font-bold ${playerSeat === 1 ? 'bg-sky-500 text-white' : 'bg-[#0B1325] text-slate-400 border border-[#1E3A5F]'}`}>P1 (เริ่มก่อน)</button>
              <button type="button" onClick={() => setPlayerSeat(2)} className={`px-2.5 py-1 rounded-lg font-bold ${playerSeat === 2 ? 'bg-sky-500 text-white' : 'bg-[#0B1325] text-slate-400 border border-[#1E3A5F]'}`}>P2 (ตามหลัง)</button>
            </div>
          )}
          <button type="button" onClick={() => resetGame(selectedGame, false)} className="btn-d py-1.5 px-3 text-[11px]">
            🔄 รีเซ็ต
          </button>
        </div>
      </div>

      {/* แถบเลือกเกม */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {GAME_OPTIONS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => resetGame(g.id, false)}
            className={`p-2.5 rounded-xl border text-left transition-all ${selectedGame === g.id ? 'bg-[#0F2547] border-amber-400 text-white shadow' : 'bg-[#050811] border-[#1E3A5F] text-slate-400 hover:text-white'}`}
          >
            <div className="font-bold text-xs truncate">{g.icon} {g.name}</div>
            <div className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">{g.desc}</div>
          </button>
        ))}
      </div>

      {/* พื้นที่กระดาน + บันทึกการเล่น */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#0B1325] p-4 rounded-2xl border border-[#1E3A5F] flex flex-col items-center justify-between gap-3">
          <div className="w-full flex items-center justify-between text-[11px] border-b border-[#1E3A5F] pb-2">
            <span className="font-bold text-sky-300">
              ตาที่ #{simState.moveCount} • {simState.status === 'ended' ? '🏁 จบเกมแล้ว' : `ตาของ: P${simState.turn}`}
            </span>
            {simState.status === 'ended' && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#050811] font-bold text-[10px]">
                {simState.winner === 'draw' ? 'ผลเสมอ' : `ผู้ชนะ: ฝั่ง ${simState.winner}`}
              </span>
            )}
          </div>

          <div className="w-full py-2">{renderBoard()}</div>

          {mode === 'player_vs_bot' && simState.status === 'playing' && (
            <div className="text-[11px] text-center">
              {simState.turn === playerSeat
                ? <span className="text-emerald-300 font-bold">👉 ถึงตาของคุณ (P{playerSeat}) แล้ว</span>
                : <span className="text-amber-300 animate-pulse">🤖 บอตกำลังคิดตาเดิน...</span>}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="bg-[#0B1325] p-3.5 rounded-2xl border border-[#1E3A5F] flex-1 flex flex-col">
            <div className="font-bold text-amber-300 mb-2 flex items-center justify-between">
              <span>📜 บันทึกตาเดิน (Move Log)</span>
              <span className="text-[10px] font-mono text-slate-400">{simState.log.length} รายการ</span>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar text-[11px]">
              {simState.log.map((entry, idx) => (
                <div key={idx} className="px-2.5 py-1.5 rounded-lg bg-[#050811] border border-[#1E3A5F]/60 text-slate-200">
                  {entry}
                </div>
              ))}
            </div>
          </div>

          {/* ส่งการ์ดชวนทดลองเล่นเข้า DM */}
          <div className="bg-[#0B1325] p-3.5 rounded-2xl border border-[#1E3A5F] space-y-2">
            <div className="font-bold text-sky-300 text-[11px]">📨 ส่งการ์ดชวนเล่นเข้า DM เพื่อทดสอบจริง</div>
            <div className="flex gap-2">
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="flex-1 min-w-0 inp py-1.5 text-[11px] bg-[#050811]"
              >
                <option value="">-- เลือกสมาชิกปลายทาง --</option>
                {users.filter((u) => u.id !== currentUser?.id && u.isActivated).map((u) => (
                  <option key={u.id} value={u.id}>{u.displayName} ({u.id})</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!targetUserId || sendingDm}
                onClick={handleSendTestInviteToDm}
                className="btn-w py-1.5 px-3 text-[11px] shrink-0 disabled:opacity-40"
              >
                {sendingDm ? 'กำลังส่ง...' : 'ส่งการ์ด'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isModal && onClose) {
    return (
      <Modal title="🧪 Owner DM Games Lab (Bot vs Bot & Play Test)" onClose={onClose} maxW="max-w-4xl">
        {content}
      </Modal>
    );
  }

  return content;
}
