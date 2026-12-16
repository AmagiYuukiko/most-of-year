import { Snowflake } from 'lucide-react';
import { Board } from '@/lib/annual';
import { save } from '@/lib/studio';
export function WinterSwitch({ board }: { board: Board }) {
  return (
    <button
      className="winterSwitch"
      role="switch"
      aria-checked={!!board.winter}
      onClick={() => save({ ...board, winter: !board.winter }, '', undefined, true)}
    >
      <Snowflake size={19} />
      圣诞特效
      <i />
    </button>
  );
}
export function Snowfall() {
  return (
    <div aria-hidden className="sky">
      {Array.from({ length: 42 }, (_, n) => (
        <img
          key={n}
          className="flake"
          alt=""
          src="/winter/crystal.svg"
          style={{
            left: ((n * 37.618) % 100) + '%',
            width: 9 + ((n * 13) % 18),
            opacity: 0.24 + ((n * 7) % 38) / 100,
            animationDuration: 24 + ((n * 11) % 22) + 's',
            animationDelay: -1 - ((n * 17) % 35) + 's',
          }}
        />
      ))}
      <img className="flight" alt="" src="/winter/sleigh.webp" />
    </div>
  );
}
export function Friends() {
  return (
    <div aria-hidden className="friends">
      <img alt="" src="/winter/tree.webp" />
      <img alt="" src="/winter/friend.webp" />
    </div>
  );
}
export function SnowCap() {
  return <img className="snowcap" alt="" src="/winter/cap.webp" />;
}
