import { Game } from './game';
import { Renderer } from './renderer';
import './style.css';

const app = document.getElementById('app')!;
const renderer = new Renderer(app);
const game = new Game();

// Wire up events
renderer.onBoardClick = (row, col) => game.handleBoardClick(row, col);
renderer.onCardClick = (index) => game.handleCardClick(index);
renderer.onDrawClick = () => game.handleDraw();
renderer.onStartClick = () => game.start();
renderer.onSkipClick = () => game.handleSkipArmageddon();

// Render on state change
game.setOnUpdate(() => renderer.render(game.state));

// Initial render
renderer.render(game.state);
