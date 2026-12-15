interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Regras do Latrelis" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Como jogar Latrelis</h2>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <ul className="rules-list">
          <li>
            <strong>Componentes:</strong> um tabuleiro 8×8 dividido em dois lados (4×8 para cada
            jogador) e uma urna com <strong>20 tetraminós</strong> (4 de cada um dos 5 formatos: I,
            O, T, L e S).
          </li>
          <li>
            <strong>Turnos alternados:</strong> na sua vez, um tetraminó é sorteado da urna. Você
            pode <strong>girar</strong> (tecla <code>R</code> ou clique direito) e{' '}
            <strong>virar/espelhar</strong> (tecla <code>F</code> ou <code>Espaço</code>) a peça,
            como uma peça física de madeira.
          </li>
          <li>
            <strong>Posicionamento livre:</strong> você pode encaixar a peça em{' '}
            <strong>qualquer lugar válido</strong> do tabuleiro 8×8 — no seu lado, no lado do
            oponente ou cruzando a linha central.
          </li>
          <li>
            <strong>Objetivo (criar buracos):</strong> manter a{' '}
            <strong>maior quantidade de espaços vazios no lado do seu oponente</strong> (e, portanto,
            menos espaços vazios no seu próprio lado).
          </li>
          <li>
            <strong>Fim de jogo:</strong> a partida termina assim que for impossível encaixar a peça
            sorteada em qualquer posição dentro dos limites do tabuleiro. Contam-se os espaços vazios
            de cada lado para definir o vencedor!
          </li>
        </ul>

        <div className="credits-box">
          <h4>Sobre o jogo original</h4>
          <div>
            <strong>Latrelis — Um jogo de ladrilhos e buracos</strong> foi desenvolvido na disciplina{' '}
            <em>MAP-2001: Matemática, Arquitetura e Design</em> (USP — IME, FAU, POLI) por Fábio
            Perez Fernandes, Gabriel Ohata Lopes Pereira, Giovanna de Melo Andrade, Gustavo
            Hungerbuhler e Ryan Eliseu Almeida Silva.
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="primary-btn" onClick={onClose}>
            Entendi, vamos jogar!
          </button>
        </div>
      </div>
    </div>
  );
}
