import { BASE_SHAPES, TETROMINO_LABELS } from '../game/tetrominoes';
import type { GameMode, PlayerId, ScoreSummary, TetrominoType } from '../game/types';
import { PiecePreview } from './PiecePreview';

interface GameOverModalProps {
  score: ScoreSummary;
  mode: GameMode;
  blockedPiece: TetrominoType | null;
  blockedPlayer: PlayerId | null;
  movesCount: number;
  onRestart: () => void;
  onInspectBoard: () => void;
}

export function GameOverModal({
  score,
  mode,
  blockedPiece,
  blockedPlayer,
  movesCount,
  onRestart,
  onInspectBoard,
}: GameOverModalProps) {
  const p1Name = mode === 'ai' ? 'Você' : 'Jogador 1';
  const p2Name = mode === 'ai' ? 'IA' : 'Jogador 2';

  let headline = 'Empate!';
  let subtitle = 'Os dois lados ficaram com a mesma quantidade de espaços vazios.';

  if (score.winner === 1) {
    headline = mode === 'ai' ? 'Você venceu!' : 'Jogador 1 venceu!';
    subtitle = `${p1Name} manteve ${score.emptyP2} espaços vazios no lado de ${p2Name} (contra ${score.emptyP1} no próprio lado).`;
  } else if (score.winner === 2) {
    headline = mode === 'ai' ? 'A IA venceu!' : 'Jogador 2 venceu!';
    subtitle = `${p2Name} manteve ${score.emptyP1} espaços vazios no lado de ${p1Name} (contra ${score.emptyP2} no próprio lado).`;
  }

  const blockedName = blockedPlayer === 1 ? p1Name : p2Name;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Fim de jogo">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">{headline}</h2>
          <button type="button" className="close-btn" onClick={onInspectBoard} aria-label="Ver tabuleiro">
            ✕
          </button>
        </div>

        <p className="objective-tip" style={{ marginBottom: 14 }}>
          {subtitle}
        </p>

        {blockedPiece && (
          <div className="blocked-banner">
            <PiecePreview type={blockedPiece} shape={BASE_SHAPES[blockedPiece]} cellSize={16} />
            <div>
              <strong>{blockedName}</strong> sorteou <strong>{TETROMINO_LABELS[blockedPiece]}</strong>
              , que não cabe em nenhuma posição do tabuleiro após {movesCount} jogadas.
            </div>
          </div>
        )}

        <div className="score-compare">
          <div className={`score-box ${score.winner === 1 ? 'is-winner' : ''}`}>
            <div className="score-box-label">Lado de {p1Name}</div>
            <div className="score-box-number">{score.emptyP1}</div>
            <div className="score-box-sub">espaços vazios</div>
          </div>
          <div className={`score-box ${score.winner === 2 ? 'is-winner' : ''}`}>
            <div className="score-box-label">Lado de {p2Name}</div>
            <div className="score-box-number">{score.emptyP2}</div>
            <div className="score-box-sub">espaços vazios</div>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="icon-btn" onClick={onInspectBoard}>
            Ver tabuleiro
          </button>
          <button type="button" className="primary-btn" onClick={onRestart}>
            Jogar novamente
          </button>
        </div>
      </div>
    </div>
  );
}
