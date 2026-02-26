import type { GameState } from './types';
import { pieceSymbol } from './chess';
import { suitSymbol, rankName } from './poker';

export class Renderer {
  private container: HTMLElement;
  private cells: HTMLElement[][] = [];
  private cardEls: HTMLElement[] = [];
  private messageEl!: HTMLElement;
  private subMessageEl!: HTMLElement;
  private scoreEl!: HTMLElement;
  private turnEl!: HTMLElement;
  private handNameEl!: HTMLElement;
  private powerUpEl!: HTMLElement;
  private drawBtn!: HTMLElement;
  private skipBtn!: HTMLElement;
  private capturedWhiteEl!: HTMLElement;
  private capturedBlackEl!: HTMLElement;
  private titleScreen!: HTMLElement;
  private startBtn!: HTMLElement;
  private aiHandArea!: HTMLElement;
  private aiCardEls: HTMLElement[] = [];
  private aiHandNameEl!: HTMLElement;
  private boardContainer!: HTMLElement;
  private pokerSection!: HTMLElement;

  onBoardClick: ((row: number, col: number) => void) | null = null;
  onCardClick: ((index: number) => void) | null = null;
  onDrawClick: (() => void) | null = null;
  onStartClick: (() => void) | null = null;
  onSkipClick: (() => void) | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.buildDOM();
  }

  private buildDOM() {
    this.container.innerHTML = '';
    const frame = this.el('div', 'arcade-frame');

    // Scanlines
    frame.appendChild(this.el('div', 'scanlines'));

    // Header
    const header = this.el('div', 'header');
    const title = this.el('div', 'title-text');
    title.textContent = '★ CHESS × POKER ★';
    const info = this.el('div', 'header-info');
    this.scoreEl = this.el('span', 'score-display');
    this.turnEl = this.el('span', 'turn-display');
    info.append(this.scoreEl, this.turnEl);
    header.append(title, info);
    frame.appendChild(header);

    // Main area
    const main = this.el('div', 'main-area');

    // Board
    this.boardContainer = this.el('div', 'board-container');
    const board = this.el('div', 'board');
    for (let r = 0; r < 8; r++) {
      this.cells[r] = [];
      for (let c = 0; c < 8; c++) {
        const cell = this.el('div', 'cell');
        cell.classList.add((r + c) % 2 === 0 ? 'cell-light' : 'cell-dark');
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        cell.addEventListener('click', () => {
          this.onBoardClick?.(r, c);
        });
        board.appendChild(cell);
        this.cells[r][c] = cell;
      }
    }
    this.boardContainer.appendChild(board);

    // Column labels
    const colLabels = this.el('div', 'col-labels');
    'abcdefgh'.split('').forEach(l => {
      const span = this.el('span', 'col-label');
      span.textContent = l;
      colLabels.appendChild(span);
    });
    this.boardContainer.appendChild(colLabels);

    // Row labels
    const rowLabels = this.el('div', 'row-labels');
    for (let i = 8; i >= 1; i--) {
      const span = this.el('span', 'row-label');
      span.textContent = String(i);
      rowLabels.appendChild(span);
    }
    this.boardContainer.appendChild(rowLabels);

    main.appendChild(this.boardContainer);

    // Side panel
    const side = this.el('div', 'side-panel');

    // AI hand area
    this.aiHandArea = this.el('div', 'ai-hand-area');
    const aiLabel = this.el('div', 'section-label');
    aiLabel.textContent = 'ENEMY HAND';
    this.aiHandArea.appendChild(aiLabel);
    const aiCards = this.el('div', 'cards-row');
    for (let i = 0; i < 5; i++) {
      const card = this.el('div', 'card card-small');
      aiCards.appendChild(card);
      this.aiCardEls.push(card);
    }
    this.aiHandArea.appendChild(aiCards);
    this.aiHandNameEl = this.el('div', 'hand-name ai-hand-name');
    this.aiHandArea.appendChild(this.aiHandNameEl);
    side.appendChild(this.aiHandArea);

    // Poker section
    this.pokerSection = this.el('div', 'poker-section');
    const pokerLabel = this.el('div', 'section-label');
    pokerLabel.textContent = 'YOUR HAND';
    this.pokerSection.appendChild(pokerLabel);

    const cardsRow = this.el('div', 'cards-row');
    for (let i = 0; i < 5; i++) {
      const card = this.el('div', 'card');
      const idx = i;
      card.addEventListener('click', () => this.onCardClick?.(idx));
      cardsRow.appendChild(card);
      this.cardEls.push(card);
    }
    this.pokerSection.appendChild(cardsRow);

    const btnRow = this.el('div', 'btn-row');
    this.drawBtn = this.el('button', 'draw-btn arcade-btn');
    this.drawBtn.textContent = 'DRAW';
    this.drawBtn.addEventListener('click', () => this.onDrawClick?.());
    btnRow.appendChild(this.drawBtn);

    this.skipBtn = this.el('button', 'skip-btn arcade-btn');
    this.skipBtn.textContent = 'DONE';
    this.skipBtn.addEventListener('click', () => this.onSkipClick?.());
    btnRow.appendChild(this.skipBtn);

    this.pokerSection.appendChild(btnRow);

    this.handNameEl = this.el('div', 'hand-name');
    this.pokerSection.appendChild(this.handNameEl);
    this.powerUpEl = this.el('div', 'power-up-display');
    this.pokerSection.appendChild(this.powerUpEl);

    side.appendChild(this.pokerSection);

    // Captured pieces
    const capturedSection = this.el('div', 'captured-section');
    const capLabel1 = this.el('div', 'section-label small-label');
    capLabel1.textContent = 'CAPTURED';
    capturedSection.appendChild(capLabel1);
    this.capturedWhiteEl = this.el('div', 'captured-row');
    this.capturedBlackEl = this.el('div', 'captured-row');
    capturedSection.append(this.capturedWhiteEl, this.capturedBlackEl);
    side.appendChild(capturedSection);

    main.appendChild(side);
    frame.appendChild(main);

    // Footer
    const footer = this.el('div', 'footer');
    this.messageEl = this.el('div', 'message');
    this.subMessageEl = this.el('div', 'sub-message');
    footer.append(this.messageEl, this.subMessageEl);
    frame.appendChild(footer);

    // Title screen overlay
    this.titleScreen = this.el('div', 'title-screen');
    const titleBig = this.el('div', 'title-big');
    titleBig.innerHTML = 'CHESS<span class="x-mark">×</span>POKER';
    const titleSub = this.el('div', 'title-sub');
    titleSub.textContent = '★ ARCADE MODE ★';
    const titleDesc = this.el('div', 'title-desc');
    titleDesc.textContent = 'ポーカーの役でチェスの駒を強化せよ!';
    this.startBtn = this.el('button', 'start-btn blink');
    this.startBtn.textContent = 'PRESS START';
    this.startBtn.addEventListener('click', () => this.onStartClick?.());
    this.titleScreen.append(titleBig, titleSub, titleDesc, this.startBtn);
    frame.appendChild(this.titleScreen);

    this.container.appendChild(frame);
  }

  render(state: GameState) {
    // Title screen
    this.titleScreen.style.display = (state.phase === 'TITLE' || state.phase === 'GAME_OVER') ? 'flex' : 'none';
    if (state.phase === 'GAME_OVER') {
      const titleBig = this.titleScreen.querySelector('.title-big') as HTMLElement;
      const titleSub = this.titleScreen.querySelector('.title-sub') as HTMLElement;
      const titleDesc = this.titleScreen.querySelector('.title-desc') as HTMLElement;
      if (titleBig) titleBig.innerHTML = state.message;
      if (titleSub) {
        if (state.winner === 'w') titleSub.textContent = '★ YOU WIN! ★';
        else if (state.winner === 'b') titleSub.textContent = 'YOU LOSE...';
        else titleSub.textContent = 'DRAW';
      }
      if (titleDesc) titleDesc.textContent = `SCORE: ${state.score}`;
      this.startBtn.textContent = 'PLAY AGAIN';
    } else if (state.phase === 'TITLE') {
      const titleBig = this.titleScreen.querySelector('.title-big') as HTMLElement;
      const titleSub = this.titleScreen.querySelector('.title-sub') as HTMLElement;
      const titleDesc = this.titleScreen.querySelector('.title-desc') as HTMLElement;
      if (titleBig) titleBig.innerHTML = 'CHESS<span class="x-mark">×</span>POKER';
      if (titleSub) titleSub.textContent = '★ ARCADE MODE ★';
      if (titleDesc) titleDesc.textContent = 'ポーカーの役でチェスの駒を強化せよ!';
      this.startBtn.textContent = 'PRESS START';
    }

    // Header
    this.scoreEl.textContent = `SCORE:${String(state.score).padStart(6, '0')}`;
    this.turnEl.textContent = `TURN:${String(state.turn).padStart(3, '0')}`;

    // Board
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = this.cells[r][c];
        const piece = state.board[r][c];

        // Reset classes
        cell.className = 'cell ' + ((r + c) % 2 === 0 ? 'cell-light' : 'cell-dark');

        // Last move highlight
        if (state.lastMove) {
          const { from, to } = state.lastMove;
          if ((r === from[0] && c === from[1]) || (r === to[0] && c === to[1])) {
            cell.classList.add('cell-last-move');
          }
        }

        // Selected piece
        if (state.selectedPos && r === state.selectedPos[0] && c === state.selectedPos[1]) {
          cell.classList.add('cell-selected');
        }

        // Valid moves
        if (state.validMoves.some(([vr, vc]) => vr === r && vc === c)) {
          const isCapture = piece && piece.color !== state.currentPlayer;
          const isDestroyTarget = state.phase === 'EXECUTE_TARGET' || state.phase === 'ARMAGEDDON_SELECT';
          if (isDestroyTarget) {
            cell.classList.add('cell-destroy');
          } else if (isCapture) {
            cell.classList.add('cell-capture');
          } else {
            cell.classList.add('cell-valid');
          }
        }

        // Check highlight
        if (piece && piece.type === 'K' && state.isCheck && piece.color === state.currentPlayer) {
          cell.classList.add('cell-check');
        }

        // Render piece
        if (piece) {
          cell.textContent = pieceSymbol(piece);
          cell.classList.add(piece.color === 'w' ? 'piece-white' : 'piece-black');
          if (piece.shieldTurns > 0) {
            cell.classList.add('piece-shielded');
          }
        } else {
          cell.textContent = '';
        }
      }
    }

    // Player cards
    const showCards = state.phase !== 'TITLE' && state.phase !== 'GAME_OVER';
    this.pokerSection.style.opacity = showCards ? '1' : '0.3';

    for (let i = 0; i < 5; i++) {
      const el = this.cardEls[i];
      const card = state.playerHand[i];
      if (card) {
        const isRed = card.suit === 'H' || card.suit === 'D';
        el.className = `card ${isRed ? 'card-red' : 'card-black'} ${card.held ? 'card-held' : ''}`;
        el.innerHTML = `<span class="card-rank">${rankName(card.rank)}</span><span class="card-suit">${suitSymbol(card.suit)}</span>${card.held ? '<span class="card-hold-label">HOLD</span>' : ''}`;
      } else {
        el.className = 'card card-empty';
        el.innerHTML = '';
      }
    }

    // Draw button visibility
    this.drawBtn.style.display = state.phase === 'HOLD' ? 'block' : 'none';
    this.skipBtn.style.display = state.phase === 'ARMAGEDDON_SELECT' ? 'block' : 'none';

    // Hand result
    if (state.handResult && state.phase !== 'HOLD') {
      this.handNameEl.textContent = `${state.handResult.nameJp}`;
      this.handNameEl.className = `hand-name hand-rank-${state.handResult.rank}`;
      this.powerUpEl.textContent = `${state.handResult.powerUpName}`;
      this.powerUpEl.className = `power-up-display power-rank-${state.handResult.rank}`;
    } else {
      this.handNameEl.textContent = '';
      this.handNameEl.className = 'hand-name';
      this.powerUpEl.textContent = '';
      this.powerUpEl.className = 'power-up-display';
    }

    // AI hand
    this.aiHandArea.style.opacity = state.showAiHand ? '1' : '0.3';
    for (let i = 0; i < 5; i++) {
      const el = this.aiCardEls[i];
      const card = state.aiHand[i];
      if (card && state.showAiHand) {
        const isRed = card.suit === 'H' || card.suit === 'D';
        el.className = `card card-small ${isRed ? 'card-red' : 'card-black'}`;
        el.innerHTML = `<span class="card-rank">${rankName(card.rank)}</span><span class="card-suit">${suitSymbol(card.suit)}</span>`;
      } else {
        el.className = 'card card-small card-back';
        el.innerHTML = '<span class="card-back-text">?</span>';
      }
    }
    if (state.aiHandResult && state.showAiHand) {
      this.aiHandNameEl.textContent = state.aiHandResult.nameJp;
    } else {
      this.aiHandNameEl.textContent = '';
    }

    // Captured pieces
    this.capturedWhiteEl.textContent = state.capturedByWhite.map(p => pieceSymbol(p)).join('');
    this.capturedBlackEl.textContent = state.capturedByBlack.map(p => pieceSymbol(p)).join('');

    // Footer messages
    this.messageEl.textContent = state.message;
    this.messageEl.className = 'message' + (state.isCheck ? ' message-check' : '');
    this.subMessageEl.textContent = state.subMessage;
  }

  private el(tag: string, className: string): HTMLElement {
    const e = document.createElement(tag);
    e.className = className;
    return e;
  }
}
