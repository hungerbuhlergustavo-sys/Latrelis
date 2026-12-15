import { getShapeBounds } from '../game/tetrominoes';
import type { CellCoord, TetrominoType } from '../game/types';

interface PiecePreviewProps {
  type: TetrominoType;
  shape: readonly CellCoord[];
  cellSize?: number;
}

/**
 * Renderiza um tetraminó em SVG com visual fiel ao tema atual (madeira ou minimalista),
 * unindo as células contíguas como uma peça sólida.
 */
export function PiecePreview({ type, shape, cellSize = 24 }: PiecePreviewProps) {
  const { rows, cols } = getShapeBounds(shape);
  const pad = 2;
  const width = cols * cellSize + pad * 2;
  const height = rows * cellSize + pad * 2;

  const occupied = new Set(shape.map(([r, c]) => `${r},${c}`));
  const fillVar = `var(--piece-${type})`;

  return (
    <span className="piece-svg-wrap" aria-label={`Peça ${type}`}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-hidden="true"
      >
        {shape.map(([r, c]) => {
          const x = pad + c * cellSize;
          const y = pad + r * cellSize;
          const hasTop = occupied.has(`${r - 1},${c}`);
          const hasBottom = occupied.has(`${r + 1},${c}`);
          const hasLeft = occupied.has(`${r},${c - 1}`);
          const hasRight = occupied.has(`${r},${c + 1}`);

          return (
            <g key={`${r},${c}`}>
              <rect
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={2.5}
                fill={fillVar}
              />
              {/* Luz superior/esquerda para efeito chanfrado */}
              {!hasTop && (
                <line
                  x1={x + 1.5}
                  y1={y + 1.5}
                  x2={x + cellSize - 1.5}
                  y2={y + 1.5}
                  stroke="var(--piece-inner-light)"
                  strokeWidth={2}
                />
              )}
              {!hasLeft && (
                <line
                  x1={x + 1.5}
                  y1={y + 1.5}
                  x2={x + 1.5}
                  y2={y + cellSize - 1.5}
                  stroke="var(--piece-inner-light)"
                  strokeWidth={2}
                />
              )}
              {/* Sombra inferior/direita */}
              {!hasBottom && (
                <line
                  x1={x + 1.5}
                  y1={y + cellSize - 1.5}
                  x2={x + cellSize - 1.5}
                  y2={y + cellSize - 1.5}
                  stroke="var(--piece-inner-dark)"
                  strokeWidth={2}
                />
              )}
              {!hasRight && (
                <line
                  x1={x + cellSize - 1.5}
                  y1={y + 1.5}
                  x2={x + cellSize - 1.5}
                  y2={y + cellSize - 1.5}
                  stroke="var(--piece-inner-dark)"
                  strokeWidth={2}
                />
              )}
              {/* Contorno externo apenas onde não há célula vizinha da mesma peça */}
              {!hasTop && (
                <line
                  x1={x}
                  y1={y}
                  x2={x + cellSize}
                  y2={y}
                  stroke="var(--piece-border)"
                  strokeWidth={1.5}
                />
              )}
              {!hasBottom && (
                <line
                  x1={x}
                  y1={y + cellSize}
                  x2={x + cellSize}
                  y2={y + cellSize}
                  stroke="var(--piece-border)"
                  strokeWidth={1.5}
                />
              )}
              {!hasLeft && (
                <line
                  x1={x}
                  y1={y}
                  x2={x}
                  y2={y + cellSize}
                  stroke="var(--piece-border)"
                  strokeWidth={1.5}
                />
              )}
              {!hasRight && (
                <line
                  x1={x + cellSize}
                  y1={y}
                  x2={x + cellSize}
                  y2={y + cellSize}
                  stroke="var(--piece-border)"
                  strokeWidth={1.5}
                />
              )}
            </g>
          );
        })}
      </svg>
    </span>
  );
}
