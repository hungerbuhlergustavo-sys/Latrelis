import type { CellCoord, TetrominoType } from './types';

export const TETROMINO_TYPES: readonly TetrominoType[] = ['I', 'O', 'T', 'L', 'S'];

export const PIECES_PER_TYPE = 4;

export const BASE_SHAPES: Record<TetrominoType, readonly CellCoord[]> = {
  I: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ],
  O: [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ],
  T: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ],
  L: [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  S: [
    [0, 1],
    [0, 2],
    [1, 0],
    [1, 1],
  ],
};

export const TETROMINO_LABELS: Record<TetrominoType, string> = {
  I: 'Barra (I)',
  O: 'Quadrado (O)',
  T: 'Tê (T)',
  L: 'Ele (L)',
  S: 'Ziguezague (S)',
};

export function normalizeShape(cells: readonly CellCoord[]): CellCoord[] {
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of cells) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  return cells
    .map(([r, c]): CellCoord => [r - minR, c - minC])
    .sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
}

export function shapeKey(cells: readonly CellCoord[]): string {
  return normalizeShape(cells)
    .map(([r, c]) => `${r},${c}`)
    .join(';');
}

export function rotateShapeCW(cells: readonly CellCoord[]): CellCoord[] {
  return normalizeShape(cells.map(([r, c]): CellCoord => [c, -r]));
}

export function rotateShapeCCW(cells: readonly CellCoord[]): CellCoord[] {
  return normalizeShape(cells.map(([r, c]): CellCoord => [-c, r]));
}

export function flipShapeHorizontal(cells: readonly CellCoord[]): CellCoord[] {
  return normalizeShape(cells.map(([r, c]): CellCoord => [r, -c]));
}

export function getShapeBounds(cells: readonly CellCoord[]): { rows: number; cols: number } {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

/**
 * Retorna a célula âncora aproximada do centro da forma para alinhar o cursor
 * de forma natural ao passar o mouse ou tocar no tabuleiro.
 */
export function getShapeAnchorOffset(cells: readonly CellCoord[]): { rowOffset: number; colOffset: number } {
  const { rows, cols } = getShapeBounds(cells);
  return {
    rowOffset: Math.floor((rows - 1) / 2),
    colOffset: Math.floor((cols - 1) / 2),
  };
}

const orientationCache = new Map<TetrominoType, CellCoord[][]>();

/**
 * Retorna todas as orientações únicas (rotações + espelhamentos) de um tetraminó.
 */
export function getUniqueOrientations(type: TetrominoType): CellCoord[][] {
  const cached = orientationCache.get(type);
  if (cached) return cached;

  const seen = new Set<string>();
  const result: CellCoord[][] = [];

  let base = normalizeShape(BASE_SHAPES[type]);
  for (let flip = 0; flip < 2; flip++) {
    let current = base;
    for (let rot = 0; rot < 4; rot++) {
      const key = shapeKey(current);
      if (!seen.has(key)) {
        seen.add(key);
        result.push(current);
      }
      current = rotateShapeCW(current);
    }
    base = flipShapeHorizontal(base);
  }

  orientationCache.set(type, result);
  return result;
}

/**
 * Verifica se o espelhamento altera a forma (ou gera uma família espelhada diferente, como L e S).
 */
export function canMeaningfullyFlip(type: TetrominoType): boolean {
  return type === 'L' || type === 'S';
}
