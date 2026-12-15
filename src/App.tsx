import { useCallback, useEffect, useMemo, useState } from 'react';
import { Board } from './components/Board';
import { GameOverModal } from './components/GameOverModal';
import { RulesModal } from './components/RulesModal';
import { UrnPanel } from './components/UrnPanel';
import { chooseAiPlacement } from './game/ai';
import {
  applyPlacement,
  canPlaceShape,
  createInitialGameState,
  evaluateBoardScore,
  findDeadHoleCells,
} from './game/engine';
import { sound } from './game/sound';
import {
  canMeaningfullyFlip,
  flipShapeHorizontal,
  getShapeAnchorOffset,
  rotateShapeCCW,
  rotateShapeCW,
} from './game/tetrominoes';
import type { AiDifficulty, CellCoord, GameMode, GameState, ThemeId } from './game/types';

export function App() {
  const [theme, setTheme] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('latrelis-theme');
    return saved === 'minimal' ? 'minimal' : 'wood';
  });
  const [mode, setMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showDeadHoles, setShowDeadHoles] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [previewCell, setPreviewCell] = useState<CellCoord | null>(null);

  const [game, setGame] = useState<GameState>(() => createInitialGameState(1));

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('latrelis-theme', theme);
  }, [theme]);

  useEffect(() => {
    sound.enabled = soundEnabled;
  }, [soundEnabled]);

  const isAiTurn = mode === 'ai' && game.status === 'playing' && game.currentPlayer === 2;
  const score = useMemo(() => evaluateBoardScore(game.board), [game.board]);
  const deadHoleCells = useMemo(() => findDeadHoleCells(game.board), [game.board]);
  const lastPieceId = game.moves.length > 0 ? game.moves[game.moves.length - 1].pieceId : null;

  const startNewGame = useCallback((nextMode?: GameMode) => {
    if (nextMode) setMode(nextMode);
    setGame(createInitialGameState(1));
    setPreviewCell(null);
    setShowGameOverModal(false);
  }, []);

  const handleRotateCW = useCallback(() => {
    if (isAiTurn || game.status !== 'playing' || !game.currentPiece) return;
    sound.playTransform();
    setGame((prev) => ({
      ...prev,
      currentShape: rotateShapeCW(prev.currentShape),
    }));
  }, [isAiTurn, game.status, game.currentPiece]);

  const handleRotateCCW = useCallback(() => {
    if (isAiTurn || game.status !== 'playing' || !game.currentPiece) return;
    sound.playTransform();
    setGame((prev) => ({
      ...prev,
      currentShape: rotateShapeCCW(prev.currentShape),
    }));
  }, [isAiTurn, game.status, game.currentPiece]);

  const handleFlip = useCallback(() => {
    if (isAiTurn || game.status !== 'playing' || !game.currentPiece) return;
    if (!canMeaningfullyFlip(game.currentPiece)) return;
    sound.playTransform();
    setGame((prev) => ({
      ...prev,
      currentShape: flipShapeHorizontal(prev.currentShape),
    }));
  }, [isAiTurn, game.status, game.currentPiece]);

  const handlePlaceAt = useCallback(
    (originRow: number, originCol: number) => {
      if (isAiTurn || game.status !== 'playing') return;
      const next = applyPlacement(game, game.currentShape, originRow, originCol);
      if (!next) {
        sound.playInvalid();
        return;
      }
      sound.playPlace();
      setGame(next);
      setPreviewCell(null);
      if (next.status === 'gameover') {
        sound.playGameOver();
        setTimeout(() => setShowGameOverModal(true), 520);
      }
    },
    [isAiTurn, game],
  );

  // Atalhos de teclado: R / Seta Cima (girar), Q (girar anti-horário), F / Espaço (virar)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showRules || showGameOverModal) {
        if (e.key === 'Escape') {
          setShowRules(false);
          setShowGameOverModal(false);
        }
        return;
      }
      if (e.key === 'r' || e.key === 'R' || e.key === 'ArrowUp') {
        e.preventDefault();
        handleRotateCW();
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        handleRotateCCW();
      } else if (e.key === 'f' || e.key === 'F' || e.key === ' ') {
        e.preventDefault();
        handleFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRotateCW, handleRotateCCW, handleFlip, showRules, showGameOverModal]);

  // Turno da IA com pequeno intervalo natural
  useEffect(() => {
    if (!isAiTurn || !game.currentPiece) return;
    const timer = window.setTimeout(() => {
      const move = chooseAiPlacement(game.board, game.currentPiece!, 2, difficulty);
      if (!move) return;
      const next = applyPlacement(game, move.shape, move.originRow, move.originCol);
      if (!next) return;
      sound.playPlace();
      setGame(next);
      if (next.status === 'gameover') {
        sound.playGameOver();
        setTimeout(() => setShowGameOverModal(true), 600);
      }
    }, 520);

    return () => window.clearTimeout(timer);
  }, [isAiTurn, game, difficulty]);

  // Verifica se há uma posição de toque pronta para confirmar
  const touchConfirmOrigin = useMemo(() => {
    if (!previewCell || isAiTurn || game.status !== 'playing') return null;
    const anchor = getShapeAnchorOffset(game.currentShape);
    const originRow = previewCell[0] - anchor.rowOffset;
    const originCol = previewCell[1] - anchor.colOffset;
    const valid = canPlaceShape(game.board, game.currentShape, originRow, originCol);
    return { originRow, originCol, valid };
  }, [previewCell, isAiTurn, game]);

  const p1Label = mode === 'ai' ? 'Seu lado' : 'Jogador 1';
  const p2Label = mode === 'ai' ? 'Lado da IA' : 'Jogador 2';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <h1 className="brand-title">LATRELIS</h1>
          <span className="brand-subtitle">Um jogo de ladrilhos e buracos</span>
        </div>

        <div className="topbar-controls">
          <div className="segmented" role="group" aria-label="Modo de jogo">
            <button
              type="button"
              className={mode === 'ai' ? 'active' : ''}
              onClick={() => startNewGame('ai')}
            >
              vs IA
            </button>
            <button
              type="button"
              className={mode === 'local' ? 'active' : ''}
              onClick={() => startNewGame('local')}
            >
              2 Jogadores
            </button>
          </div>

          {mode === 'ai' && (
            <div className="segmented" role="group" aria-label="Dificuldade da IA">
              <button
                type="button"
                className={difficulty === 'easy' ? 'active' : ''}
                onClick={() => setDifficulty('easy')}
              >
                Fácil
              </button>
              <button
                type="button"
                className={difficulty === 'medium' ? 'active' : ''}
                onClick={() => setDifficulty('medium')}
              >
                Médio
              </button>
              <button
                type="button"
                className={difficulty === 'hard' ? 'active' : ''}
                onClick={() => setDifficulty('hard')}
              >
                Mestre
              </button>
            </div>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'wood' ? 'minimal' : 'wood'))}
            title="Alternar estilo visual"
          >
            {theme === 'wood' ? '🪵 Madeira' : '◻ Minimal'}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'Desativar som' : 'Ativar som'}
            aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>

          <button type="button" className="icon-btn" onClick={() => setShowRules(true)}>
            ? Regras
          </button>

          <button type="button" className="icon-btn" onClick={() => startNewGame()}>
            ↻ Nova
          </button>
        </div>
      </header>

      <main className="main-grid">
        <div className="board-column">
          {/* Território Superior (Jogador 2 / IA) */}
          <div
            className={`territory-strip ${
              game.status === 'playing' && game.currentPlayer === 2 ? 'is-active' : ''
            }`}
          >
            <div className="territory-identity">
              <span className="territory-swatch p2" />
              <span className="territory-name">
                {p2Label}
                {game.status === 'playing' && game.currentPlayer === 2 && (
                  <span className="turn-pill">{mode === 'ai' ? 'Pensando' : 'Vez'}</span>
                )}
              </span>
            </div>
            <div className="territory-stats">
              <span>
                Vazios: <strong className="stat-value">{score.emptyP2}</strong>
              </span>
              {score.deadHolesP2 > 0 && (
                <span className="dead-badge" title="Espaços vazios impossíveis de preencher">
                  {score.deadHolesP2} fixos
                </span>
              )}
            </div>
          </div>

          {/* Tabuleiro 8x8 */}
          <Board
            board={game.board}
            activeShape={game.currentShape}
            interactive={!isAiTurn && game.status === 'playing'}
            isGameOver={game.status === 'gameover'}
            lastPieceId={lastPieceId}
            deadHoleCells={deadHoleCells}
            showDeadHoles={showDeadHoles}
            previewCell={previewCell}
            onPreviewCellChange={setPreviewCell}
            onPlaceAt={handlePlaceAt}
            onRightClickRotate={handleRotateCW}
          />

          {/* Território Inferior (Jogador 1 / Você) */}
          <div
            className={`territory-strip ${
              game.status === 'playing' && game.currentPlayer === 1 ? 'is-active' : ''
            }`}
          >
            <div className="territory-identity">
              <span className="territory-swatch p1" />
              <span className="territory-name">
                {p1Label}
                {game.status === 'playing' && game.currentPlayer === 1 && (
                  <span className="turn-pill">Sua vez</span>
                )}
              </span>
            </div>
            <div className="territory-stats">
              <span>
                Vazios: <strong className="stat-value">{score.emptyP1}</strong>
              </span>
              {score.deadHolesP1 > 0 && (
                <span className="dead-badge" title="Espaços vazios impossíveis de preencher">
                  {score.deadHolesP1} fixos
                </span>
              )}
            </div>
          </div>

          {/* Barra contextual em dispositivos touch quando há preview selecionado */}
          {touchConfirmOrigin && (
            <div className="touch-confirm-bar">
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {touchConfirmOrigin.valid
                  ? 'Posição válida — toque novamente ou confirme'
                  : 'Posição inválida — ajuste ou gire a peça'}
              </span>
              <button
                type="button"
                className="primary-btn"
                disabled={!touchConfirmOrigin.valid}
                onClick={() =>
                  handlePlaceAt(touchConfirmOrigin.originRow, touchConfirmOrigin.originCol)
                }
              >
                Encaixar
              </button>
            </div>
          )}

          {game.status === 'gameover' && !showGameOverModal && (
            <div className="touch-confirm-bar">
              <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                Partida encerrada ({score.emptyP1} × {score.emptyP2} vazios)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setShowGameOverModal(true)}
                >
                  Ver placar
                </button>
                <button type="button" className="primary-btn" onClick={() => startNewGame()}>
                  Nova partida
                </button>
              </div>
            </div>
          )}
        </div>

        <UrnPanel
          urn={game.urn}
          currentPiece={game.currentPiece}
          currentShape={game.currentShape}
          isAiTurn={isAiTurn}
          isGameOver={game.status === 'gameover'}
          showDeadHoles={showDeadHoles}
          onToggleDeadHoles={() => setShowDeadHoles((v) => !v)}
          onRotate={handleRotateCW}
          onFlip={handleFlip}
        />
      </main>

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {showGameOverModal && game.status === 'gameover' && (
        <GameOverModal
          score={score}
          mode={mode}
          blockedPiece={game.blockedPiece}
          blockedPlayer={game.blockedPlayer}
          movesCount={game.moves.length}
          onRestart={() => startNewGame()}
          onInspectBoard={() => setShowGameOverModal(false)}
        />
      )}
    </div>
  );
}

export default App;
