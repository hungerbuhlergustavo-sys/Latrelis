import {
  BOARD_SIZE,
  HALF_SIZE,
  cloneBoard,
  evaluateBoardScore,
  getAllValidPlacements,
  type ValidPlacement,
} from './engine';
import type { AiDifficulty, BoardGrid, PlayerId, TetrominoType } from './types';

function scoreBoardForPlayer(board: BoardGrid, aiPlayer: PlayerId): number {
  const score = evaluateBoardScore(board);

  // Para aiPlayer = 2 (linhas 0..3):
  //   queremos MAXIMIZAR emptyP1 (buracos no lado do Jogador 1)
  //   e MINIMIZAR emptyP2 (preencher o próprio lado da IA)
  const oppEmpty = aiPlayer === 2 ? score.emptyP1 : score.emptyP2;
  const ownEmpty = aiPlayer === 2 ? score.emptyP2 : score.emptyP1;
  const oppDead = aiPlayer === 2 ? score.deadHolesP1 : score.deadHolesP2;
  const ownDead = aiPlayer === 2 ? score.deadHolesP2 : score.deadHolesP1;

  // Diferença direta de espaços vazios (critério de vitória)
  let value = (oppEmpty - ownEmpty) * 10;

  // Buracos permanentes (< 4 células) são ouro no lado adversário e veneno no próprio lado!
  value += oppDead * 18;
  value -= ownDead * 22;

  // Pequena heurística de fragmentação: células vazias isoladas ou com poucos vizinhos vazios
  // no lado adversário dificultam o oponente a preencher o lado dele.
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) continue;
      let emptyNeighbors = 0;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === null) {
          emptyNeighbors++;
        }
      }
      const isOwnSide = aiPlayer === 2 ? r < HALF_SIZE : r >= HALF_SIZE;
      if (isOwnSide) {
        // No próprio lado, preferimos espaço contíguo (mais vizinhos vazios) para caber peças futuras
        value += emptyNeighbors * 0.45;
      } else {
        // No lado adversário, preferimos células mais encurraladas (menos vizinhos vazios)
        value += (4 - emptyNeighbors) * 0.65;
      }
    }
  }

  return value;
}

export function chooseAiPlacement(
  board: BoardGrid,
  piece: TetrominoType,
  aiPlayer: PlayerId,
  difficulty: AiDifficulty,
  rng: () => number = Math.random,
): ValidPlacement | null {
  const placements = getAllValidPlacements(board, piece);
  if (placements.length === 0) return null;

  if (difficulty === 'easy') {
    // 55% completamente aleatório, 45% escolhe entre as top 8 jogadas
    if (rng() < 0.55) {
      return placements[Math.floor(rng() * placements.length)];
    }
  }

  const scored = placements.map((placement) => {
    const nextBoard = cloneBoard(board);
    for (const [r, c] of placement.cells) {
      nextBoard[r][c] = { pieceId: 999, type: piece, placedBy: aiPlayer };
    }
    const baseScore = scoreBoardForPlayer(nextBoard, aiPlayer);
    const noise =
      difficulty === 'easy'
        ? (rng() - 0.5) * 18
        : difficulty === 'medium'
          ? (rng() - 0.5) * 7
          : (rng() - 0.5) * 0.6;
    return { placement, score: baseScore + noise };
  });

  scored.sort((a, b) => b.score - a.score);

  if (difficulty === 'easy') {
    const poolSize = Math.min(8, scored.length);
    return scored[Math.floor(rng() * poolSize)].placement;
  }

  if (difficulty === 'medium') {
    const poolSize = Math.min(3, scored.length);
    return scored[Math.floor(rng() * poolSize)].placement;
  }

  return scored[0].placement;
}
