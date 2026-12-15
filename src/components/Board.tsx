import { useMemo } from 'react';
import { BOARD_SIZE, HALF_SIZE, canPlaceShape, getAbsoluteCells } from '../game/engine';
import { getShapeAnchorOffset } from '../game/tetrominoes';
import type { BoardGrid, CellCoord } from '../game/types';

interface BoardProps {
  board: BoardGrid;
  activeShape: readonly CellCoord[];
  interactive: boolean;
  isGameOver: boolean;
  lastPieceId: number | null;
  deadHoleCells: Set<string>;
  showDeadHoles: boolean;
  previewCell: CellCoord | null;
  onPreviewCellChange: (cell: CellCoord | null) => void;
  onPlaceAt: (originRow: number, originCol: number) => void;
  onRightClickRotate: () => void;
}

export function Board({
  board,
  activeShape,
  interactive,
  isGameOver,
  lastPieceId,
  deadHoleCells,
  showDeadHoles,
  previewCell,
  onPreviewCellChange,
  onPlaceAt,
  onRightClickRotate,
}: BoardProps) {
  const anchor = useMemo(() => getShapeAnchorOffset(activeShape), [activeShape]);

  const ghostInfo = useMemo(() => {
    if (!interactive || !previewCell || activeShape.length === 0) {
      return { cells: new Set<string>(), valid: false, originRow: -1, originCol: -1 };
    }
    const originRow = previewCell[0] - anchor.rowOffset;
    const originCol = previewCell[1] - anchor.colOffset;
    const valid = canPlaceShape(board, activeShape, originRow, originCol);
    const abs = getAbsoluteCells(activeShape, originRow, originCol);
    const cells = new Set<string>();
    for (const [r, c] of abs) {
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
        cells.add(`${r},${c}`);
      }
    }
    return { cells, valid, originRow, originCol };
  }, [interactive, previewCell, activeShape, anchor, board]);

  const handleCellPointerEnter = (r: number, c: number, pointerType: string) => {
    if (!interactive) return;
    if (pointerType === 'mouse') {
      onPreviewCellChange([r, c]);
    }
  };

  const handleCellPointerDown = (r: number, c: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      const originRow = r - anchor.rowOffset;
      const originCol = c - anchor.colOffset;
      onPlaceAt(originRow, originCol);
    } else {
      // Touch / Pen: primeiro toque seleciona o preview; segundo toque na mesma célula válida encaixa
      if (previewCell && previewCell[0] === r && previewCell[1] === c) {
        const originRow = r - anchor.rowOffset;
        const originCol = c - anchor.colOffset;
        onPlaceAt(originRow, originCol);
      } else {
        onPreviewCellChange([r, c]);
      }
    }
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || e.pointerType === 'mouse') return;
    if (e.buttons === 0) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const cellEl = el?.closest<HTMLElement>('[data-row][data-col]');
    if (!cellEl) return;
    const r = Number(cellEl.dataset.row);
    const c = Number(cellEl.dataset.col);
    if (!Number.isNaN(r) && !Number.isNaN(c)) {
      onPreviewCellChange([r, c]);
    }
  };

  return (
    <div
      className="board-frame"
      onContextMenu={(e) => {
        e.preventDefault();
        if (interactive) {
          onRightClickRotate();
        }
      }}
    >
      <div
        className="board-grid"
        role="grid"
        aria-label="Tabuleiro 8 por 8 do Latrelis"
        onPointerLeave={() => onPreviewCellChange(null)}
        onPointerMove={handleGridPointerMove}
      >
        {Array.from({ length: BOARD_SIZE }, (_, r) =>
          Array.from({ length: BOARD_SIZE }, (_, c) => {
            const cell = board[r][c];
            const key = `${r},${c}`;
            const isAlt = (r + c) % 2 === 1;
            const sideClass = r < HALF_SIZE ? 'side-p2' : 'side-p1';
            const isMidlineTop = r === HALF_SIZE - 1;
            const isGhost = ghostInfo.cells.has(key);
            const isDeadHole = cell === null && deadHoleCells.has(key);

            const joinTop = cell !== null && r > 0 && board[r - 1][c]?.pieceId === cell.pieceId;
            const joinBottom =
              cell !== null && r < BOARD_SIZE - 1 && board[r + 1][c]?.pieceId === cell.pieceId;
            const joinLeft = cell !== null && c > 0 && board[r][c - 1]?.pieceId === cell.pieceId;
            const joinRight =
              cell !== null && c < BOARD_SIZE - 1 && board[r][c + 1]?.pieceId === cell.pieceId;

            const cellClasses = [
              'board-cell',
              sideClass,
              isAlt ? 'alt' : '',
              isMidlineTop ? 'midline-top' : '',
              c === BOARD_SIZE - 1 ? 'last-col' : '',
              r === BOARD_SIZE - 1 ? 'last-row' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={key}
                data-row={r}
                data-col={c}
                role="gridcell"
                className={cellClasses}
                onPointerEnter={(e) => handleCellPointerEnter(r, c, e.pointerType)}
                onPointerDown={(e) => handleCellPointerDown(r, c, e)}
              >
                {cell && (
                  <div
                    className={[
                      'placed-tile',
                      `type-${cell.type}`,
                      joinTop ? 'join-top' : '',
                      joinBottom ? 'join-bottom' : '',
                      joinLeft ? 'join-left' : '',
                      joinRight ? 'join-right' : '',
                      cell.pieceId === lastPieceId ? 'just-placed' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                )}

                {isGhost && (
                  <div className={`ghost-tile ${ghostInfo.valid ? 'valid' : 'invalid'}`} />
                )}

                {cell === null && isGameOver && <div className="gameover-hole-mark" />}

                {!isGameOver && showDeadHoles && isDeadHole && <div className="dead-hole-dot" />}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
