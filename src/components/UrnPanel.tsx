import { countUrnByType } from '../game/engine';
import {
  BASE_SHAPES,
  PIECES_PER_TYPE,
  TETROMINO_LABELS,
  TETROMINO_TYPES,
  canMeaningfullyFlip,
} from '../game/tetrominoes';
import type { CellCoord, TetrominoType } from '../game/types';
import { PiecePreview } from './PiecePreview';

interface UrnPanelProps {
  urn: readonly TetrominoType[];
  currentPiece: TetrominoType | null;
  currentShape: readonly CellCoord[];
  isAiTurn: boolean;
  isGameOver: boolean;
  showDeadHoles: boolean;
  onToggleDeadHoles: () => void;
  onRotate: () => void;
  onFlip: () => void;
}

export function UrnPanel({
  urn,
  currentPiece,
  currentShape,
  isAiTurn,
  isGameOver,
  showDeadHoles,
  onToggleDeadHoles,
  onRotate,
  onFlip,
}: UrnPanelProps) {
  const counts = countUrnByType(urn);
  const canFlip = currentPiece ? canMeaningfullyFlip(currentPiece) : false;
  const controlsDisabled = isAiTurn || isGameOver || !currentPiece;

  return (
    <aside className="side-panel">
      {/* Peça sorteada atual */}
      <section className="card" aria-label="Peça sorteada">
        <div className="card-header">
          <h2 className="card-title">Peça da vez</h2>
          <span className="urn-count-badge">Urna: {urn.length} / 20</span>
        </div>

        <div className="active-piece-stage">
          {isAiTurn && !isGameOver ? (
            <div className="ai-thinking">IA analisando o tabuleiro…</div>
          ) : currentPiece ? (
            <>
              <PiecePreview type={currentPiece} shape={currentShape} cellSize={28} />
              <div className="active-piece-label">{TETROMINO_LABELS[currentPiece]}</div>
            </>
          ) : (
            <div className="active-piece-label">Partida encerrada</div>
          )}
        </div>

        <div className="piece-actions">
          <button
            type="button"
            className="action-btn"
            onClick={onRotate}
            disabled={controlsDisabled}
            title="Rotacionar 90° (R ou botão direito)"
          >
            ↻ Girar <span className="kbd">R</span>
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={onFlip}
            disabled={controlsDisabled || !canFlip}
            title={
              canFlip
                ? 'Espelhar/virar peça (F ou Espaço)'
                : 'Esta peça é simétrica ao espelhar'
            }
          >
            ⇄ Virar <span className="kbd">F</span>
          </button>
        </div>

        <div className="shortcuts-row">
          <span>Clique direito: girar</span>
          <span>•</span>
          <span>Espaço / F: virar</span>
        </div>
      </section>

      {/* Inventário da urna */}
      <section className="card" aria-label="Peças restantes na urna">
        <div className="card-header">
          <h2 className="card-title">Na urna</h2>
          <span className="urn-count-badge">{urn.length} restantes</span>
        </div>

        <div className="urn-grid">
          {TETROMINO_TYPES.map((type) => {
            const left = counts[type];
            const isCurrent = currentPiece === type;
            return (
              <div
                key={type}
                className={[
                  'urn-item',
                  isCurrent ? 'is-current' : '',
                  left === 0 && !isCurrent ? 'is-empty' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={`${TETROMINO_LABELS[type]}: ${left} de ${PIECES_PER_TYPE} na urna`}
              >
                <PiecePreview type={type} shape={BASE_SHAPES[type]} cellSize={11} />
                <span className="urn-item-count">
                  {left}/{PIECES_PER_TYPE}
                </span>
              </div>
            );
          })}
        </div>

        <div className="toggle-row">
          <label htmlFor="dead-holes-toggle">Marcar buracos permanentes (&lt;4 casas)</label>
          <input
            id="dead-holes-toggle"
            type="checkbox"
            checked={showDeadHoles}
            onChange={onToggleDeadHoles}
          />
        </div>
      </section>

      {/* Lembrete rápido do objetivo */}
      <section className="card">
        <p className="objective-tip">
          <strong>Objetivo inverso ao Tetris:</strong> posicione as peças em qualquer parte do
          tabuleiro 8×8 para preencher o seu lado e <strong>criar buracos no lado do oponente</strong>
          . Quem mantiver mais espaços vazios no lado adversário ao final vence!
        </p>
      </section>
    </aside>
  );
}
