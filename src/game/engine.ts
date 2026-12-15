import {
  BASE_SHAPES,
  PIECES_PER_TYPE,
  TETROMINO_TYPES,
  getUniqueOrientations,
  normalizeShape,
} from './tetrominoes';
import type {
  BoardGrid,
  CellCoord,
  GameState,
  PlayerId,
  ScoreSummary,
  TetrominoType,
} from './types';

export const BOARD_SIZE = 8;
export const HALF_SIZE = 4; // Linhas 0..3 = Jogador 2 (superior), Linhas 4..7 = Jogador 1 (inferior)

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null),
  );
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => row.slice());
}

/**
 * Cria a urna com 20 tetraminós (4 de cada um dos 5 tipos) embaralhados com Fisher-Yates.
 */
export function createShuffledUrn(rng: () => number = Math.random): TetrominoType[] {
  const urn: TetrominoType[] = [];
  for (const type of TETROMINO_TYPES) {
    for (let i = 0; i < PIECES_PER_TYPE; i++) {
      urn.push(type);
    }
  }
  for (let i = urn.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [urn[i], urn[j]] = [urn[j], urn[i]];
  }
  return urn;
}

export function countUrnByType(urn: readonly TetrominoType[]): Record<TetrominoType, number> {
  const counts: Record<TetrominoType, number> = { I: 0, O: 0, T: 0, L: 0, S: 0 };
  for (const t of urn) {
    counts[t]++;
  }
  return counts;
}

export function getAbsoluteCells(
  shape: readonly CellCoord[],
  originRow: number,
  originCol: number,
): CellCoord[] {
  return shape.map(([dr, dc]): CellCoord => [originRow + dr, originCol + dc]);
}

export function canPlaceShape(
  board: BoardGrid,
  shape: readonly CellCoord[],
  originRow: number,
  originCol: number,
): boolean {
  for (const [dr, dc] of shape) {
    const r = originRow + dr;
    const c = originCol + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) {
      return false;
    }
    if (board[r][c] !== null) {
      return false;
    }
  }
  return true;
}

export interface ValidPlacement {
  shape: CellCoord[];
  originRow: number;
  originCol: number;
  cells: CellCoord[];
}

export function getAllValidPlacements(
  board: BoardGrid,
  type: TetrominoType,
): ValidPlacement[] {
  const orientations = getUniqueOrientations(type);
  const placements: ValidPlacement[] = [];

  for (const shape of orientations) {
    let maxR = 0;
    let maxC = 0;
    for (const [dr, dc] of shape) {
      if (dr > maxR) maxR = dr;
      if (dc > maxC) maxC = dc;
    }
    for (let r = 0; r <= BOARD_SIZE - 1 - maxR; r++) {
      for (let c = 0; c <= BOARD_SIZE - 1 - maxC; c++) {
        if (canPlaceShape(board, shape, r, c)) {
          placements.push({
            shape,
            originRow: r,
            originCol: c,
            cells: getAbsoluteCells(shape, r, c),
          });
        }
      }
    }
  }
  return placements;
}

export function hasAnyValidPlacement(board: BoardGrid, type: TetrominoType): boolean {
  const orientations = getUniqueOrientations(type);
  for (const shape of orientations) {
    let maxR = 0;
    let maxC = 0;
    for (const [dr, dc] of shape) {
      if (dr > maxR) maxR = dr;
      if (dc > maxC) maxC = dc;
    }
    for (let r = 0; r <= BOARD_SIZE - 1 - maxR; r++) {
      for (let c = 0; c <= BOARD_SIZE - 1 - maxC; c++) {
        if (canPlaceShape(board, shape, r, c)) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Retorna um conjunto de chaves "r,c" correspondentes a células vazias que pertencem
 * a componentes conexos com menos de 4 células (buracos permanentes onde nenhum tetraminó cabe).
 */
export function findDeadHoleCells(board: BoardGrid): Set<string> {
  const visited = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => false),
  );
  const dead = new Set<string>();
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null || visited[r][c]) continue;

      const comp: CellCoord[] = [];
      const queue: CellCoord[] = [[r, c]];
      visited[r][c] = true;

      while (queue.length > 0) {
        const [cr, cc] = queue.pop()!;
        comp.push([cr, cc]);
        for (const [dr, dc] of dirs) {
          const nr = cr + dr;
          const nc = cc + dc;
          if (
            nr >= 0 &&
            nr < BOARD_SIZE &&
            nc >= 0 &&
            nc < BOARD_SIZE &&
            board[nr][nc] === null &&
            !visited[nr][nc]
          ) {
            visited[nr][nc] = true;
            queue.push([nr, nc]);
          }
        }
      }

      if (comp.length < 4) {
        for (const [hr, hc] of comp) {
          dead.add(`${hr},${hc}`);
        }
      }
    }
  }

  return dead;
}

export function getTerritoryOfRow(row: number): PlayerId {
  return row < HALF_SIZE ? 2 : 1;
}

export function evaluateBoardScore(board: BoardGrid): ScoreSummary {
  let emptyP1 = 0;
  let emptyP2 = 0;
  let deadHolesP1 = 0;
  let deadHolesP2 = 0;

  const deadSet = findDeadHoleCells(board);

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] === null) {
        const isDead = deadSet.has(`${r},${c}`);
        if (r < HALF_SIZE) {
          emptyP2++;
          if (isDead) deadHolesP2++;
        } else {
          emptyP1++;
          if (isDead) deadHolesP1++;
        }
      }
    }
  }

  // Objetivo: manter a maior quantidade de espaços vazios no lado do OPONENTE.
  // Jogador 1 vence se emptyP2 > emptyP1; Jogador 2 vence se emptyP1 > emptyP2.
  let winner: PlayerId | 'draw' = 'draw';
  if (emptyP2 > emptyP1) {
    winner = 1;
  } else if (emptyP1 > emptyP2) {
    winner = 2;
  }

  return { emptyP1, emptyP2, deadHolesP1, deadHolesP2, winner };
}

export function createInitialGameState(
  startingPlayer: PlayerId = 1,
  rng: () => number = Math.random,
): GameState {
  const urn = createShuffledUrn(rng);
  const firstPiece = urn.pop()!;
  return {
    board: createEmptyBoard(),
    urn,
    currentPlayer: startingPlayer,
    currentPiece: firstPiece,
    currentShape: normalizeShape(BASE_SHAPES[firstPiece]),
    status: 'playing',
    blockedPiece: null,
    blockedPlayer: null,
    winner: null,
    moves: [],
    nextPieceId: 1,
  };
}

export function applyPlacement(
  state: GameState,
  shape: readonly CellCoord[],
  originRow: number,
  originCol: number,
): GameState | null {
  if (state.status !== 'playing' || !state.currentPiece) {
    return null;
  }
  if (!canPlaceShape(state.board, shape, originRow, originCol)) {
    return null;
  }

  const nextBoard = cloneBoard(state.board);
  const cells = getAbsoluteCells(shape, originRow, originCol);
  const pieceId = state.nextPieceId;

  for (const [r, c] of cells) {
    nextBoard[r][c] = {
      pieceId,
      type: state.currentPiece,
      placedBy: state.currentPlayer,
    };
  }

  const nextMoves = [
    ...state.moves,
    {
      pieceId,
      type: state.currentPiece,
      placedBy: state.currentPlayer,
      cells,
    },
  ];

  const nextPlayer: PlayerId = state.currentPlayer === 1 ? 2 : 1;
  const nextUrn = state.urn.slice();

  if (nextUrn.length === 0) {
    const score = evaluateBoardScore(nextBoard);
    return {
      ...state,
      board: nextBoard,
      urn: nextUrn,
      currentPlayer: nextPlayer,
      currentPiece: null,
      currentShape: [],
      status: 'gameover',
      blockedPiece: null,
      blockedPlayer: null,
      winner: score.winner,
      moves: nextMoves,
      nextPieceId: pieceId + 1,
    };
  }

  const drawnPiece = nextUrn.pop()!;
  const canFit = hasAnyValidPlacement(nextBoard, drawnPiece);

  if (!canFit) {
    const score = evaluateBoardScore(nextBoard);
    return {
      ...state,
      board: nextBoard,
      urn: nextUrn,
      currentPlayer: nextPlayer,
      currentPiece: null,
      currentShape: [],
      status: 'gameover',
      blockedPiece: drawnPiece,
      blockedPlayer: nextPlayer,
      winner: score.winner,
      moves: nextMoves,
      nextPieceId: pieceId + 1,
    };
  }

  return {
    ...state,
    board: nextBoard,
    urn: nextUrn,
    currentPlayer: nextPlayer,
    currentPiece: drawnPiece,
    currentShape: normalizeShape(BASE_SHAPES[drawnPiece]),
    status: 'playing',
    blockedPiece: null,
    blockedPlayer: null,
    winner: null,
    moves: nextMoves,
    nextPieceId: pieceId + 1,
  };
}
