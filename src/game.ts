import type { Board, Color, GamePhase, GameState, Pos, PowerUpType } from './types';
import {
  createInitialBoard, getAllLegalMoves, getLegalMoves, getPseudoLegalMoves,
  getQueenModeMoves, getBoostedMoves, getEmptySquares, getDestroyableEnemies,
  makeMove, isInCheck, isCheckmate, isStalemate, cloneBoard, evaluateBoard,
  PIECE_VALUES,
} from './chess';
import { createDeck, drawCards, redrawHand, evaluateHand } from './poker';
import * as sfx from './sound';

function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: 'w',
    phase: 'TITLE',
    deck: createDeck(),
    playerHand: [],
    aiHand: [],
    currentPowerUp: 'NORMAL',
    selectedPos: null,
    validMoves: [],
    capturedByWhite: [],
    capturedByBlack: [],
    score: 0,
    turn: 1,
    message: 'INSERT COIN',
    subMessage: 'PRESS START TO PLAY',
    handResult: null,
    aiHandResult: null,
    movesRemaining: 0,
    destroysRemaining: 0,
    isCheck: false,
    winner: null,
    lastMove: null,
    showAiHand: false,
  };
}

export class Game {
  state: GameState;
  private onUpdate: (() => void) | null = null;

  constructor() {
    this.state = createInitialState();
  }

  setOnUpdate(fn: () => void) {
    this.onUpdate = fn;
  }

  private emit() {
    this.onUpdate?.();
  }

  private setPhase(phase: GamePhase, msg?: string, sub?: string) {
    this.state.phase = phase;
    if (msg !== undefined) this.state.message = msg;
    if (sub !== undefined) this.state.subMessage = sub;
    this.emit();
  }

  // ===== Title / Start =====
  start() {
    sfx.initAudio();
    sfx.playCoinInsert();
    this.state = createInitialState();
    this.state.phase = 'DEAL';
    this.state.message = '';
    this.state.subMessage = '';
    this.emit();
    this.startPlayerTurn();
  }

  // ===== Player Turn =====
  private startPlayerTurn() {
    // Decrement shields on player's pieces
    this.decrementShields('w');
    this.state.currentPlayer = 'w';
    this.state.selectedPos = null;
    this.state.validMoves = [];
    this.state.handResult = null;
    this.state.showAiHand = false;

    // Check for game end
    if (this.checkGameEnd('w')) return;

    this.state.isCheck = isInCheck(this.state.board, 'w');

    // Deal cards
    if (this.state.deck.length < 10) {
      this.state.deck = createDeck();
    }
    const { drawn, remaining } = drawCards(this.state.deck, 5);
    this.state.playerHand = drawn;
    this.state.deck = remaining;

    this.setPhase('HOLD', 'DRAW PHASE', 'カードを選んでHOLDし、DRAWを押せ');
    sfx.playCardDeal();
  }

  handleCardClick(index: number) {
    if (this.state.phase !== 'HOLD') return;
    this.state.playerHand[index].held = !this.state.playerHand[index].held;
    sfx.playCardFlip();
    this.emit();
  }

  handleDraw() {
    if (this.state.phase !== 'HOLD') return;

    const { newHand, remaining } = redrawHand(this.state.deck, this.state.playerHand);
    this.state.playerHand = newHand;
    this.state.deck = remaining;
    sfx.playCardFlip();

    // Evaluate hand
    const result = evaluateHand(this.state.playerHand);
    this.state.handResult = result;
    this.state.currentPowerUp = result.powerUp;
    sfx.playPowerUp(result.rank);

    this.setPhase('REVEAL', `★ ${result.nameJp} ★`, `POWER: ${result.powerUpName} - ${result.powerUpDesc}`);

    // Auto-advance to move phase after delay
    setTimeout(() => {
      this.beginMovePhase();
    }, 1800);
  }

  private beginMovePhase() {
    const pu = this.state.currentPowerUp;

    if (pu === 'ARMAGEDDON') {
      this.state.destroysRemaining = 3;
      this.state.validMoves = getDestroyableEnemies(this.state.board, 'w');
      this.setPhase('ARMAGEDDON_SELECT', 'ARMAGEDDON', `敵駒を選んで除去せよ (残り${this.state.destroysRemaining})`);
      return;
    }

    if (pu === 'DOUBLE' || pu === 'FORTRESS') {
      this.state.movesRemaining = 2;
    } else {
      this.state.movesRemaining = 1;
    }

    if (pu === 'WARP' || pu === 'DIMENSION') {
      this.setPhase('WARP_SELECT', 'WARP', '移動する自分の駒を選べ');
      return;
    }

    this.state.isCheck = isInCheck(this.state.board, 'w');
    this.setPhase('SELECT_PIECE', 'MOVE PHASE', this.state.isCheck ? '★ CHECK! ★ 王を守れ!' : '移動する駒を選べ');
  }

  // ===== Board Clicks =====
  handleBoardClick(row: number, col: number) {
    const s = this.state;
    switch (s.phase) {
      case 'SELECT_PIECE':
      case 'SECOND_MOVE_SELECT':
        this.handlePieceSelect(row, col);
        break;
      case 'SELECT_MOVE':
      case 'SECOND_MOVE_DEST':
        this.handleMoveSelect(row, col);
        break;
      case 'EXECUTE_TARGET':
        this.handleExecuteTarget(row, col);
        break;
      case 'ARMAGEDDON_SELECT':
        this.handleArmageddonTarget(row, col);
        break;
      case 'WARP_SELECT':
        this.handleWarpSelect(row, col);
        break;
      case 'WARP_DEST':
        this.handleWarpDest(row, col);
        break;
    }
  }

  private handlePieceSelect(row: number, col: number) {
    const piece = this.state.board[row][col];
    if (!piece || piece.color !== 'w') {
      // If a piece is selected and user clicks a valid move target
      if (this.state.selectedPos && this.state.validMoves.some(([r, c]) => r === row && c === col)) {
        this.handleMoveSelect(row, col);
        return;
      }
      return;
    }

    this.state.selectedPos = [row, col];
    const pu = this.state.currentPowerUp;
    let movesFn = getPseudoLegalMoves;
    if (pu === 'QUEEN') movesFn = getQueenModeMoves;
    if (pu === 'BOOST') movesFn = getBoostedMoves;

    this.state.validMoves = getLegalMoves(this.state.board, [row, col], movesFn);
    sfx.playSelect();
    this.emit();
  }

  private handleMoveSelect(row: number, col: number) {
    const s = this.state;
    if (!s.selectedPos) return;

    // Allow re-selecting own piece
    const clickedPiece = s.board[row][col];
    if (clickedPiece && clickedPiece.color === 'w') {
      this.handlePieceSelect(row, col);
      return;
    }

    if (!s.validMoves.some(([r, c]) => r === row && c === col)) return;

    // Make the move
    const { newBoard, captured } = makeMove(s.board, s.selectedPos, [row, col]);
    s.lastMove = { from: s.selectedPos, to: [row, col] };
    s.board = newBoard;

    if (captured) {
      s.capturedByWhite.push(captured);
      s.score += PIECE_VALUES[captured.type] * 10;
      sfx.playCapture();
    } else {
      sfx.playMove();
    }

    s.selectedPos = null;
    s.validMoves = [];

    // Apply power-up effects after move
    const movedPiece = s.board[row][col];
    const pu = s.currentPowerUp;

    if (pu === 'SHIELD' && movedPiece) {
      movedPiece.shieldTurns = 2;
      sfx.playShield();
    }

    if (pu === 'FORTRESS') {
      this.applyShieldAll('w');
      sfx.playShield();
    }

    // Check for game end after player move
    if (this.checkGameEnd('b')) return;

    s.movesRemaining--;

    if (pu === 'EXECUTE' && s.movesRemaining === 0) {
      const targets = getDestroyableEnemies(s.board, 'w');
      if (targets.length > 0) {
        s.destroysRemaining = 1;
        s.validMoves = targets;
        this.setPhase('EXECUTE_TARGET', 'EXECUTE', '除去する敵駒を選べ');
        return;
      }
    }

    if (s.movesRemaining > 0) {
      const phase = s.phase === 'SELECT_MOVE' ? 'SECOND_MOVE_SELECT' : 'SELECT_PIECE';
      s.isCheck = isInCheck(s.board, 'w');
      this.setPhase(phase as GamePhase, 'DOUBLE MOVE', `2回目の移動 - 駒を選べ`);
      return;
    }

    this.endPlayerTurn();
  }

  private handleWarpSelect(row: number, col: number) {
    const piece = this.state.board[row][col];
    if (!piece || piece.color !== 'w') return;

    this.state.selectedPos = [row, col];
    // For warp, filter empty squares that don't leave king in check
    const empties = getEmptySquares(this.state.board);
    const legal: Pos[] = [];
    for (const [tr, tc] of empties) {
      const testBoard = cloneBoard(this.state.board);
      testBoard[tr][tc] = { ...testBoard[row][col]! };
      testBoard[row][col] = null;
      if (!isInCheck(testBoard, 'w')) {
        legal.push([tr, tc]);
      }
    }
    this.state.validMoves = legal;
    sfx.playSelect();
    this.setPhase('WARP_DEST', 'WARP', 'テレポート先を選べ');
  }

  private handleWarpDest(row: number, col: number) {
    const s = this.state;
    if (!s.selectedPos) return;

    // Allow re-selecting own piece
    const clickedPiece = s.board[row][col];
    if (clickedPiece && clickedPiece.color === 'w') {
      this.handleWarpSelect(row, col);
      return;
    }

    if (!s.validMoves.some(([r, c]) => r === row && c === col)) return;

    const [fr, fc] = s.selectedPos;
    const newBoard = cloneBoard(s.board);
    newBoard[row][col] = { ...newBoard[fr][fc]! };
    newBoard[row][col]!.hasMoved = true;
    // Shield for warp
    newBoard[row][col]!.shieldTurns = 2;
    newBoard[fr][fc] = null;
    s.board = newBoard;
    s.lastMove = { from: s.selectedPos, to: [row, col] };
    s.selectedPos = null;
    s.validMoves = [];
    sfx.playMove();
    sfx.playShield();

    if (this.checkGameEnd('b')) return;

    // DIMENSION: also gets to destroy an enemy
    if (s.currentPowerUp === 'DIMENSION') {
      const targets = getDestroyableEnemies(s.board, 'w');
      if (targets.length > 0) {
        s.destroysRemaining = 1;
        s.validMoves = targets;
        this.setPhase('EXECUTE_TARGET', 'DIMENSION', '除去する敵駒を選べ');
        return;
      }
    }

    this.endPlayerTurn();
  }

  private handleExecuteTarget(row: number, col: number) {
    const s = this.state;
    if (!s.validMoves.some(([r, c]) => r === row && c === col)) return;

    const target = s.board[row][col];
    if (target) {
      s.capturedByWhite.push(target);
      s.score += PIECE_VALUES[target.type] * 15;
      s.board[row][col] = null;
      sfx.playDestroy();
    }

    s.destroysRemaining--;
    s.validMoves = [];

    if (this.checkGameEnd('b')) return;
    this.endPlayerTurn();
  }

  private handleArmageddonTarget(row: number, col: number) {
    const s = this.state;
    if (!s.validMoves.some(([r, c]) => r === row && c === col)) return;

    const target = s.board[row][col];
    if (target) {
      s.capturedByWhite.push(target);
      s.score += PIECE_VALUES[target.type] * 20;
      s.board[row][col] = null;
      sfx.playDestroy();
    }

    s.destroysRemaining--;

    if (this.checkGameEnd('b')) return;

    if (s.destroysRemaining > 0) {
      s.validMoves = getDestroyableEnemies(s.board, 'w');
      if (s.validMoves.length > 0) {
        this.setPhase('ARMAGEDDON_SELECT', 'ARMAGEDDON', `敵駒を選んで除去せよ (残り${s.destroysRemaining})`);
        return;
      }
    }

    // After armageddon, do a normal move
    s.movesRemaining = 1;
    s.isCheck = isInCheck(s.board, 'w');
    this.setPhase('SELECT_PIECE', 'MOVE PHASE', '移動する駒を選べ');
  }

  handleSkipArmageddon() {
    const s = this.state;
    if (s.phase !== 'ARMAGEDDON_SELECT') return;
    s.destroysRemaining = 0;
    s.movesRemaining = 1;
    s.validMoves = [];
    s.isCheck = isInCheck(s.board, 'w');
    this.setPhase('SELECT_PIECE', 'MOVE PHASE', '移動する駒を選べ');
  }

  private endPlayerTurn() {
    this.state.selectedPos = null;
    this.state.validMoves = [];
    this.state.currentPowerUp = 'NORMAL';
    this.emit();

    setTimeout(() => {
      this.startAiTurn();
    }, 600);
  }

  // ===== AI Turn =====
  private startAiTurn() {
    this.decrementShields('b');
    this.state.currentPlayer = 'b';

    if (this.checkGameEnd('b')) return;
    this.state.isCheck = isInCheck(this.state.board, 'b');

    // AI draws cards
    if (this.state.deck.length < 10) {
      this.state.deck = createDeck();
    }
    const { drawn, remaining } = drawCards(this.state.deck, 5);
    this.state.aiHand = drawn;
    this.state.deck = remaining;

    const result = evaluateHand(drawn);
    this.state.aiHandResult = result;
    this.state.showAiHand = true;

    this.setPhase('AI_TURN', 'ENEMY TURN', `${result.nameJp} → ${result.powerUpName}`);

    // AI thinks and moves after a delay
    setTimeout(() => {
      this.executeAiTurn(result.powerUp);
    }, 1500);
  }

  private executeAiTurn(powerUp: PowerUpType) {
    const s = this.state;
    const board = s.board;

    // Apply AI power-up effects
    if (powerUp === 'ARMAGEDDON') {
      // AI destroys up to 3 player pieces (by value)
      const targets = getDestroyableEnemies(board, 'b')
        .map(pos => ({ pos, val: PIECE_VALUES[board[pos[0]][pos[1]]!.type] }))
        .sort((a, b) => b.val - a.val)
        .slice(0, 3);
      for (const t of targets) {
        const piece = board[t.pos[0]][t.pos[1]];
        if (piece) {
          s.capturedByBlack.push(piece);
          board[t.pos[0]][t.pos[1]] = null;
          sfx.playDestroy();
        }
      }
    }

    if (powerUp === 'EXECUTE' || powerUp === 'DIMENSION') {
      // AI destroys 1 highest value player piece
      const targets = getDestroyableEnemies(board, 'b')
        .map(pos => ({ pos, val: PIECE_VALUES[board[pos[0]][pos[1]]!.type] }))
        .sort((a, b) => b.val - a.val);
      if (targets.length > 0) {
        const t = targets[0];
        const piece = board[t.pos[0]][t.pos[1]];
        if (piece) {
          s.capturedByBlack.push(piece);
          board[t.pos[0]][t.pos[1]] = null;
          sfx.playDestroy();
        }
      }
    }

    // Determine number of moves
    const numMoves = (powerUp === 'DOUBLE' || powerUp === 'FORTRESS') ? 2 : 1;

    for (let m = 0; m < numMoves; m++) {
      // Rebuild legal moves after potential board changes
      const allMoves = getAllLegalMoves(board, 'b');
      if (allMoves.length === 0) break;

      const bestMove = this.pickAiMove(board, allMoves, powerUp);
      if (!bestMove) break;

      const { newBoard, captured } = makeMove(board, bestMove.from, bestMove.to);
      s.board = newBoard;
      s.lastMove = bestMove;

      if (captured) {
        s.capturedByBlack.push(captured);
        if (captured.type !== 'K') sfx.playCapture();
      } else {
        sfx.playMove();
      }

      // Apply post-move effects
      const movedPiece = s.board[bestMove.to[0]][bestMove.to[1]];
      if ((powerUp === 'SHIELD' || powerUp === 'DIMENSION') && movedPiece) {
        movedPiece.shieldTurns = 2;
      }
      if (powerUp === 'FORTRESS') {
        this.applyShieldAll('b');
      }

      if (this.checkGameEnd('w')) return;
    }

    // WARP: AI teleports a random piece to a good square (simplified)
    if (powerUp === 'WARP' || powerUp === 'DIMENSION') {
      // Already handled with normal move for simplicity
    }

    s.showAiHand = false;
    s.aiHandResult = null;

    if (this.checkGameEnd('w')) return;
    this.emit();

    setTimeout(() => {
      this.state.turn++;
      this.startPlayerTurn();
    }, 600);
  }

  private pickAiMove(board: Board, moves: Array<{ from: Pos; to: Pos }>, _powerUp: PowerUpType): { from: Pos; to: Pos } | null {
    if (moves.length === 0) return null;

    // Minimax depth 2
    let bestScore = Infinity;
    let bestMoves: Array<{ from: Pos; to: Pos }> = [];

    for (const move of moves) {
      const { newBoard } = makeMove(board, move.from, move.to);
      const score = this.minimax(newBoard, 2, -Infinity, Infinity, true);
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }

    // Pick randomly among best moves for variety
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  private minimax(board: Board, depth: number, alpha: number, beta: number, maximizing: boolean): number {
    const color = maximizing ? 'w' : 'b';
    const moves = getAllLegalMoves(board, color);

    if (moves.length === 0) {
      if (isInCheck(board, color)) {
        return maximizing ? -99999 + (3 - depth) : 99999 - (3 - depth);
      }
      return 0;
    }

    if (depth === 0) return evaluateBoard(board);

    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const { newBoard } = makeMove(board, move.from, move.to);
        const score = this.minimax(newBoard, depth - 1, alpha, beta, false);
        maxEval = Math.max(maxEval, score);
        alpha = Math.max(alpha, score);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const { newBoard } = makeMove(board, move.from, move.to);
        const score = this.minimax(newBoard, depth - 1, alpha, beta, true);
        minEval = Math.min(minEval, score);
        beta = Math.min(beta, score);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  // ===== Utilities =====
  private decrementShields(color: Color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.state.board[r][c];
        if (p && p.color === color && p.shieldTurns > 0) {
          p.shieldTurns--;
        }
      }
    }
  }

  private applyShieldAll(color: Color) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.state.board[r][c];
        if (p && p.color === color) {
          p.shieldTurns = 2;
        }
      }
    }
  }

  private checkGameEnd(color: Color): boolean {
    if (isCheckmate(this.state.board, color)) {
      const winner = color === 'w' ? 'b' : 'w';
      this.state.winner = winner;
      this.state.isCheck = true;
      if (winner === 'w') {
        this.state.score += 50000;
        sfx.playCheckmate();
        this.setPhase('GAME_OVER', 'CHECKMATE!', 'YOU WIN! - PRESS START TO PLAY AGAIN');
      } else {
        sfx.playCheckmate();
        this.setPhase('GAME_OVER', 'CHECKMATE!', 'YOU LOSE... - PRESS START TO PLAY AGAIN');
      }
      return true;
    }

    if (isStalemate(this.state.board, color)) {
      this.state.winner = 'draw';
      sfx.playCheck();
      this.setPhase('GAME_OVER', 'STALEMATE!', 'DRAW - PRESS START TO PLAY AGAIN');
      return true;
    }

    if (isInCheck(this.state.board, color)) {
      this.state.isCheck = true;
      if (color === 'w') sfx.playCheck();
    } else {
      this.state.isCheck = false;
    }

    return false;
  }
}
