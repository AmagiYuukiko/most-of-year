import { Layers, ChevronRight } from 'lucide-react';
import { Board, Deck, decks } from '@/lib/annual';
import { WinterSwitch } from './Winter';
export function DeckRail({ board, choose }: { board: Board; choose: (d: Deck) => void }) {
  return (
    <div className="rail">
      <h2>
        <Layers size={19} />
        榜单目录
      </h2>
      <p>选择一套，追加或替换题目</p>
      <div className="railList">
        {decks.map((d) => (
          <button
            key={d.id}
            onClick={() => choose(d)}
            aria-current={d.id === board.deckId ? 'true' : undefined}
          >
            <small>0{d.order}</small>
            <img alt="" src={'/art/deck' + d.order + '.webp'} />
            <span>{d.name}</span>
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
      <WinterSwitch board={board} />
    </div>
  );
}
