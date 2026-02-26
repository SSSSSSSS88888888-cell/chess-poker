// ===== Chess Types =====
export type PieceType = 'P' | 'R' | 'N' | 'B' | 'Q' | 'K';
export type Color = 'w' | 'b';

export interface Piece {
  type: PieceType;
  color: Color;
  hasMoved: boolean;
  shieldTurns: number;
}

export type Board = (Piece | null)[][];
export type Pos = [number, number];

export interface Move {
  from: Pos;
  to: Pos;
}

// ===== Poker Types =====
export type Suit = 'S' | 'H' | 'D' | 'C';

export interface Card {
  suit: Suit;
  rank: number; // 1=Ace ... 13=King
  held: boolean;
}

export type HandRank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface HandResult {
  rank: HandRank;
  name: string;
  nameJp: string;
  powerUp: PowerUpType;
  powerUpName: string;
  powerUpDesc: string;
}

// ===== Power-up Types =====
export type PowerUpType =
  | 'NORMAL'
  | 'SHIELD'
  | 'BOOST'
  | 'DOUBLE'
  | 'QUEEN'
  | 'WARP'
  | 'FORTRESS'
  | 'EXECUTE'
  | 'DIMENSION'
  | 'ARMAGEDDON';

// ===== Game State =====
export type GamePhase =
  | 'TITLE'
  | 'DEAL'
  | 'HOLD'
  | 'REVEAL'
  | 'SELECT_PIECE'
  | 'SELECT_MOVE'
  | 'EXECUTE_TARGET'
  | 'SECOND_MOVE_SELECT'
  | 'SECOND_MOVE_DEST'
  | 'ARMAGEDDON_SELECT'
  | 'WARP_SELECT'
  | 'WARP_DEST'
  | 'AI_TURN'
  | 'ANIMATING'
  | 'GAME_OVER';

export interface GameState {
  board: Board;
  currentPlayer: Color;
  phase: GamePhase;
  deck: Card[];
  playerHand: Card[];
  aiHand: Card[];
  currentPowerUp: PowerUpType;
  selectedPos: Pos | null;
  validMoves: Pos[];
  capturedByWhite: Piece[];
  capturedByBlack: Piece[];
  score: number;
  turn: number;
  message: string;
  subMessage: string;
  handResult: HandResult | null;
  aiHandResult: HandResult | null;
  movesRemaining: number;
  destroysRemaining: number;
  isCheck: boolean;
  winner: Color | 'draw' | null;
  lastMove: { from: Pos; to: Pos } | null;
  showAiHand: boolean;
}
