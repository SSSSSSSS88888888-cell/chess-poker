import type { Card, HandResult, HandRank, Suit } from './types';

const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
const SUIT_SYMBOLS: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const RANK_NAMES: Record<number, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
  8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
};

export function suitSymbol(suit: Suit): string {
  return SUIT_SYMBOLS[suit];
}

export function rankName(rank: number): string {
  return RANK_NAMES[rank] ?? '?';
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ suit, rank, held: false });
    }
  }
  return shuffle(deck);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function drawCards(deck: Card[], count: number): { drawn: Card[]; remaining: Card[] } {
  const drawn = deck.slice(0, count).map(c => ({ ...c, held: false }));
  const remaining = deck.slice(count);
  return { drawn, remaining };
}

export function redrawHand(deck: Card[], hand: Card[]): { newHand: Card[]; remaining: Card[] } {
  let remaining = [...deck];
  const newHand = hand.map(card => {
    if (card.held) return { ...card };
    if (remaining.length === 0) return { ...card, held: false };
    const drawn = { ...remaining[0], held: false };
    remaining = remaining.slice(1);
    return drawn;
  });
  return { newHand, remaining };
}

export function evaluateHand(hand: Card[]): HandResult {
  const ranks = hand.map(c => c.rank).sort((a, b) => a - b);
  const suits = hand.map(c => c.suit);

  const isFlush = suits.every(s => s === suits[0]);

  // Check straight
  let isStraight = false;
  const uniqueRanks = [...new Set(ranks)];
  if (uniqueRanks.length === 5) {
    const min = uniqueRanks[0];
    const max = uniqueRanks[4];
    if (max - min === 4) {
      isStraight = true;
    }
    // Ace-high straight: A,10,J,Q,K
    if (uniqueRanks[0] === 1 && uniqueRanks[1] === 10 && uniqueRanks[2] === 11 && uniqueRanks[3] === 12 && uniqueRanks[4] === 13) {
      isStraight = true;
    }
  }

  // Count groups
  const counts: Record<number, number> = {};
  for (const r of ranks) counts[r] = (counts[r] || 0) + 1;
  const groups = Object.values(counts).sort((a, b) => b - a);

  const isRoyal = isStraight && isFlush && ranks.includes(1) && ranks.includes(13);

  if (isRoyal) return makeResult(9);
  if (isStraight && isFlush) return makeResult(8);
  if (groups[0] === 4) return makeResult(7);
  if (groups[0] === 3 && groups[1] === 2) return makeResult(6);
  if (isFlush) return makeResult(5);
  if (isStraight) return makeResult(4);
  if (groups[0] === 3) return makeResult(3);
  if (groups[0] === 2 && groups[1] === 2) return makeResult(2);
  if (groups[0] === 2) return makeResult(1);
  return makeResult(0);
}

const HAND_DATA: Array<{
  name: string; nameJp: string;
  powerUp: HandResult['powerUp']; powerUpName: string; powerUpDesc: string;
}> = [
  { name: 'HIGH CARD', nameJp: 'ハイカード', powerUp: 'NORMAL', powerUpName: 'NORMAL', powerUpDesc: '通常移動' },
  { name: 'ONE PAIR', nameJp: 'ワンペア', powerUp: 'SHIELD', powerUpName: 'SHIELD', powerUpDesc: '移動した駒にバリア付与' },
  { name: 'TWO PAIR', nameJp: 'ツーペア', powerUp: 'BOOST', powerUpName: 'BOOST', powerUpDesc: 'ナイトの動きを追加' },
  { name: 'THREE OF A KIND', nameJp: 'スリーカード', powerUp: 'DOUBLE', powerUpName: 'DOUBLE MOVE', powerUpDesc: '2回移動可能' },
  { name: 'STRAIGHT', nameJp: 'ストレート', powerUp: 'QUEEN', powerUpName: 'QUEEN MODE', powerUpDesc: 'クイーンの動きで移動' },
  { name: 'FLUSH', nameJp: 'フラッシュ', powerUp: 'WARP', powerUpName: 'WARP', powerUpDesc: '任意の空きマスへ移動' },
  { name: 'FULL HOUSE', nameJp: 'フルハウス', powerUp: 'FORTRESS', powerUpName: 'FORTRESS', powerUpDesc: '移動+全駒バリア付与' },
  { name: 'FOUR OF A KIND', nameJp: 'フォーカード', powerUp: 'EXECUTE', powerUpName: 'EXECUTE', powerUpDesc: '移動+敵駒1つ除去' },
  { name: 'STRAIGHT FLUSH', nameJp: 'ストレートフラッシュ', powerUp: 'DIMENSION', powerUpName: 'DIMENSION', powerUpDesc: 'ワープ+敵駒1つ除去' },
  { name: 'ROYAL FLUSH', nameJp: 'ロイヤルフラッシュ', powerUp: 'ARMAGEDDON', powerUpName: 'ARMAGEDDON', powerUpDesc: '敵駒を最大3つ除去' },
];

function makeResult(rank: HandRank): HandResult {
  const d = HAND_DATA[rank];
  return { rank, name: d.name, nameJp: d.nameJp, powerUp: d.powerUp, powerUpName: d.powerUpName, powerUpDesc: d.powerUpDesc };
}
