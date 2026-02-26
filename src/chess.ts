import type { Board, Color, Piece, PieceType, Pos } from './types';

const ROOK_DIRS: Pos[] = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const BISHOP_DIRS: Pos[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL_DIRS: Pos[] = [...ROOK_DIRS, ...BISHOP_DIRS];
const KNIGHT_OFFSETS: Pos[] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];

export const PIECE_VALUES: Record<PieceType, number> = {
  P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000,
};

const PIECE_SYMBOLS: Record<string, string> = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

export function pieceSymbol(piece: Piece): string {
  return PIECE_SYMBOLS[piece.color + piece.type] ?? '?';
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function makePiece(type: PieceType, color: Color): Piece {
  return { type, color, hasMoved: false, shieldTurns: 0 };
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank: PieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = makePiece(backRank[c], 'b');
    board[1][c] = makePiece('P', 'b');
    board[6][c] = makePiece('P', 'w');
    board[7][c] = makePiece(backRank[c], 'w');
  }
  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.map(cell => cell ? { ...cell } : null));
}

function getSlidingMoves(board: Board, r: number, c: number, color: Color, dirs: Pos[]): Pos[] {
  const moves: Pos[] = [];
  for (const [dr, dc] of dirs) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push([nr, nc]);
      } else {
        if (target.color !== color && target.shieldTurns === 0) {
          moves.push([nr, nc]);
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}

function getJumpMoves(board: Board, r: number, c: number, color: Color, offsets: Pos[]): Pos[] {
  const moves: Pos[] = [];
  for (const [dr, dc] of offsets) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (!target || (target.color !== color && target.shieldTurns === 0)) {
        moves.push([nr, nc]);
      }
    }
  }
  return moves;
}

function getPawnMoves(board: Board, r: number, c: number, color: Color): Pos[] {
  const moves: Pos[] = [];
  const dir = color === 'w' ? -1 : 1;
  const startRow = color === 'w' ? 6 : 1;

  // Forward 1
  if (inBounds(r + dir, c) && !board[r + dir][c]) {
    moves.push([r + dir, c]);
    // Forward 2
    if (r === startRow && !board[r + 2 * dir][c]) {
      moves.push([r + 2 * dir, c]);
    }
  }

  // Captures
  for (const dc of [-1, 1]) {
    const nr = r + dir, nc = c + dc;
    if (inBounds(nr, nc)) {
      const target = board[nr][nc];
      if (target && target.color !== color && target.shieldTurns === 0) {
        moves.push([nr, nc]);
      }
    }
  }
  return moves;
}

export function getPseudoLegalMoves(board: Board, pos: Pos): Pos[] {
  const [r, c] = pos;
  const piece = board[r][c];
  if (!piece) return [];

  switch (piece.type) {
    case 'P': return getPawnMoves(board, r, c, piece.color);
    case 'R': return getSlidingMoves(board, r, c, piece.color, ROOK_DIRS);
    case 'B': return getSlidingMoves(board, r, c, piece.color, BISHOP_DIRS);
    case 'Q': return getSlidingMoves(board, r, c, piece.color, ALL_DIRS);
    case 'N': return getJumpMoves(board, r, c, piece.color, KNIGHT_OFFSETS);
    case 'K': return getJumpMoves(board, r, c, piece.color, ALL_DIRS);
  }
}

// Get pseudo-legal moves with queen-like movement (for QUEEN power-up)
export function getQueenModeMoves(board: Board, pos: Pos): Pos[] {
  const [r, c] = pos;
  const piece = board[r][c];
  if (!piece) return [];
  return getSlidingMoves(board, r, c, piece.color, ALL_DIRS);
}

// Get pseudo-legal moves with knight movement added (for BOOST power-up)
export function getBoostedMoves(board: Board, pos: Pos): Pos[] {
  const [r, c] = pos;
  const piece = board[r][c];
  if (!piece) return [];
  const normal = getPseudoLegalMoves(board, pos);
  const knightMoves = getJumpMoves(board, r, c, piece.color, KNIGHT_OFFSETS);
  const seen = new Set(normal.map(p => p[0] * 8 + p[1]));
  for (const m of knightMoves) {
    const key = m[0] * 8 + m[1];
    if (!seen.has(key)) {
      normal.push(m);
      seen.add(key);
    }
  }
  return normal;
}

// Get all empty squares (for WARP/TELEPORT power-up)
export function getEmptySquares(board: Board): Pos[] {
  const squares: Pos[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (!board[r][c]) squares.push([r, c]);
    }
  }
  return squares;
}

// Get all enemy positions except king (for EXECUTE/ARMAGEDDON power-up)
export function getDestroyableEnemies(board: Board, myColor: Color): Pos[] {
  const enemies: Pos[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color !== myColor && p.type !== 'K' && p.shieldTurns === 0) {
        enemies.push([r, c]);
      }
    }
  }
  return enemies;
}

export function findKing(board: Board, color: Color): Pos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'K' && p.color === color) return [r, c];
    }
  }
  return null;
}

export function isSquareAttacked(board: Board, pos: Pos, byColor: Color): boolean {
  const [tr, tc] = pos;

  // Knight attacks
  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const nr = tr + dr, nc = tc + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'N') return true;
    }
  }

  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // Pawns of byColor attack in this direction
  for (const dc of [-1, 1]) {
    const nr = tr + pawnDir, nc = tc + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'P') return true;
    }
  }

  // King attacks
  for (const [dr, dc] of ALL_DIRS) {
    const nr = tr + dr, nc = tc + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'K') return true;
    }
  }

  // Sliding attacks (rook/queen on rank/file, bishop/queen on diagonals)
  for (const [dr, dc] of ROOK_DIRS) {
    let nr = tr + dr, nc = tc + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  for (const [dr, dc] of BISHOP_DIRS) {
    let nr = tr + dr, nc = tc + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isInCheck(board: Board, color: Color): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const enemy = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingPos, enemy);
}

export function getLegalMoves(board: Board, pos: Pos, getMovesFn = getPseudoLegalMoves): Pos[] {
  const [r, c] = pos;
  const piece = board[r][c];
  if (!piece) return [];

  const pseudoMoves = getMovesFn(board, pos);
  const legal: Pos[] = [];

  for (const [tr, tc] of pseudoMoves) {
    const testBoard = cloneBoard(board);
    testBoard[tr][tc] = { ...testBoard[r][c]! };
    testBoard[r][c] = null;
    // Handle pawn promotion for legality check
    if (testBoard[tr][tc]!.type === 'P') {
      const promoRow = piece.color === 'w' ? 0 : 7;
      if (tr === promoRow) testBoard[tr][tc]!.type = 'Q';
    }
    if (!isInCheck(testBoard, piece.color)) {
      legal.push([tr, tc]);
    }
  }
  return legal;
}

export function makeMove(board: Board, from: Pos, to: Pos): { newBoard: Board; captured: Piece | null } {
  const newBoard = cloneBoard(board);
  const [fr, fc] = from;
  const [tr, tc] = to;
  const captured = newBoard[tr][tc];
  newBoard[tr][tc] = { ...newBoard[fr][fc]! };
  newBoard[tr][tc]!.hasMoved = true;
  newBoard[fr][fc] = null;

  // Pawn promotion
  const piece = newBoard[tr][tc]!;
  if (piece.type === 'P') {
    const promoRow = piece.color === 'w' ? 0 : 7;
    if (tr === promoRow) {
      piece.type = 'Q';
    }
  }

  return { newBoard, captured };
}

export function getAllLegalMoves(board: Board, color: Color): Move[] {
  const moves: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color) {
        const targets = getLegalMoves(board, [r, c]);
        for (const to of targets) {
          moves.push({ from: [r, c], to });
        }
      }
    }
  }
  return moves;
}

// Import Move type locally
interface Move {
  from: Pos;
  to: Pos;
}

export function isCheckmate(board: Board, color: Color): boolean {
  return isInCheck(board, color) && getAllLegalMoves(board, color).length === 0;
}

export function isStalemate(board: Board, color: Color): boolean {
  return !isInCheck(board, color) && getAllLegalMoves(board, color).length === 0;
}

export function evaluateBoard(board: Board): number {
  let score = 0;
  const centerBonus = [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 5, 10, 10, 5, 0, 0],
    [0, 5, 10, 20, 20, 10, 5, 0],
    [0, 5, 10, 20, 20, 10, 5, 0],
    [0, 0, 5, 10, 10, 5, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = PIECE_VALUES[piece.type] + centerBonus[r][c];
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}
