import { describe, expect, it } from 'vitest';
import {
  BOARD_SIZE,
  applyPlacement,
  canPlaceShape,
  countUrnByType,
  createEmptyBoard,
  createInitialGameState,
  createShuffledUrn,
  evaluateBoardScore,
  findDeadHoleCells,
  getAllValidPlacements,
} from './engine';
import {
  BASE_SHAPES,
  flipShapeHorizontal,
  getUniqueOrientations,
  rotateShapeCW,
} from './tetrominoes';
import { chooseAiPlacement } from './ai';

describe('Tetrominoes', () => {
  it('generates the exact number of unique orientations for each free tetromino', () => {
    expect(getUniqueOrientations('O')).toHaveLength(1);
    expect(getUniqueOrientations('I')).toHaveLength(2);
    expect(getUniqueOrientations('T')).toHaveLength(4);
    expect(getUniqueOrientations('S')).toHaveLength(4);
    expect(getUniqueOrientations('L')).toHaveLength(8);
  });

  it('rotates and flips shapes while staying normalized at origin (0,0)', () => {
    const l = BASE_SHAPES.L;
    const rotated = rotateShapeCW(l);
    const flipped = flipShapeHorizontal(l);
    expect(Math.min(...rotated.map(([r]) => r))).toBe(0);
    expect(Math.min(...rotated.map(([, c]) => c))).toBe(0);
    expect(Math.min(...flipped.map(([r]) => r))).toBe(0);
    expect(Math.min(...flipped.map(([, c]) => c))).toBe(0);
  });
});

describe('Latrelis Engine', () => {
  it('creates an urn with 20 tetrominoes (4 of each type)', () => {
    const urn = createShuffledUrn();
    expect(urn).toHaveLength(20);
    const counts = countUrnByType(urn);
    expect(counts).toEqual({ I: 4, O: 4, T: 4, L: 4, S: 4 });
  });

  it('starts with 19 pieces left in urn and 1 active piece', () => {
    const state = createInitialGameState(1);
    expect(state.urn).toHaveLength(19);
    expect(state.currentPiece).not.toBeNull();
    expect(state.currentShape).toHaveLength(4);
    expect(state.status).toBe('playing');
  });

  it('evaluates victory by most empty spaces on opponent side', () => {
    const board = createEmptyBoard();
    // Preenche 1 peça no lado do Jogador 1 (linhas 4..7)
    board[4][0] = { pieceId: 1, type: 'I', placedBy: 1 };
    board[4][1] = { pieceId: 1, type: 'I', placedBy: 1 };
    board[4][2] = { pieceId: 1, type: 'I', placedBy: 1 };
    board[4][3] = { pieceId: 1, type: 'I', placedBy: 1 };

    const score = evaluateBoardScore(board);
    expect(score.emptyP1).toBe(28);
    expect(score.emptyP2).toBe(32);
    // Jogador 1 manteve 32 vazios no lado do Jogador 2 vs 28 no seu lado -> Jogador 1 vence
    expect(score.winner).toBe(1);
  });

  it('allows placing pieces crossing the midline between territories', () => {
    const board = createEmptyBoard();
    // I vertical cruzando linhas 2, 3, 4, 5
    const verticalI = rotateShapeCW(BASE_SHAPES.I);
    expect(canPlaceShape(board, verticalI, 2, 3)).toBe(true);
  });

  it('detects permanent dead holes (< 4 connected empty cells)', () => {
    const board = createEmptyBoard();
    // Isola a célula (0,0) bloqueando (0,1) e (1,0)
    board[0][1] = { pieceId: 1, type: 'O', placedBy: 1 };
    board[1][0] = { pieceId: 1, type: 'O', placedBy: 1 };

    const dead = findDeadHoleCells(board);
    expect(dead.has('0,0')).toBe(true);
    expect(dead.size).toBe(1);
  });

  it('plays a complete AI vs AI game until gameover without errors', () => {
    let state = createInitialGameState(1);
    let safety = 0;

    while (state.status === 'playing' && safety < 25) {
      safety++;
      const move = chooseAiPlacement(state.board, state.currentPiece!, state.currentPlayer, 'hard');
      expect(move).not.toBeNull();
      const next = applyPlacement(state, move!.shape, move!.originRow, move!.originCol);
      expect(next).not.toBeNull();
      state = next!;
    }

    expect(state.status).toBe('gameover');
    expect(state.moves.length).toBeGreaterThanOrEqual(8);
    expect(state.moves.length).toBeLessThanOrEqual(16); // 16 * 4 = 64 células
    expect(state.winner).not.toBeNull();

    if (state.blockedPiece) {
      expect(getAllValidPlacements(state.board, state.blockedPiece)).toHaveLength(0);
    }

    // Confere consistência total das 64 casas
    const score = evaluateBoardScore(state.board);
    const occupied = state.moves.length * 4;
    expect(occupied + score.emptyP1 + score.emptyP2).toBe(BOARD_SIZE * BOARD_SIZE);
  });
});
