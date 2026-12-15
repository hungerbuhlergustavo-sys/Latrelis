export type PlayerId = 1 | 2;

export type TetrominoType = 'I' | 'O' | 'T' | 'L' | 'S';

export type CellCoord = readonly [row: number, col: number];

export interface PlacedCell {
  pieceId: number;
  type: TetrominoType;
  placedBy: PlayerId;
}

export type BoardGrid = (PlacedCell | null)[][];

export type GameMode = 'local' | 'ai';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

export type ThemeId = 'wood' | 'minimal';

export interface MoveRecord {
  pieceId: number;
  type: TetrominoType;
  placedBy: PlayerId;
  cells: CellCoord[];
}

export interface ScoreSummary {
  /** Espaços vazios no lado do Jogador 1 (linhas 4..7) */
  emptyP1: number;
  /** Espaços vazios no lado do Jogador 2 (linhas 0..3) */
  emptyP2: number;
  /** Buracos permanentes (< 4 células conexas) no lado do Jogador 1 */
  deadHolesP1: number;
  /** Buracos permanentes (< 4 células conexas) no lado do Jogador 2 */
  deadHolesP2: number;
  /** Vencedor: 1 se emptyP2 > emptyP1, 2 se emptyP1 > emptyP2, 'draw' se iguais */
  winner: PlayerId | 'draw';
}

export interface GameState {
  board: BoardGrid;
  urn: TetrominoType[];
  currentPlayer: PlayerId;
  currentPiece: TetrominoType | null;
  currentShape: CellCoord[];
  status: 'playing' | 'gameover';
  blockedPiece: TetrominoType | null;
  blockedPlayer: PlayerId | null;
  winner: PlayerId | 'draw' | null;
  moves: MoveRecord[];
  nextPieceId: number;
}
