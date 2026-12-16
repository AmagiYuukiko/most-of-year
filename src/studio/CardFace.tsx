import { angles } from '@/lib/angles';
import { Card, question } from '@/lib/annual';
import { seal, memory } from '@/lib/memory';
import { quoted } from '@/lib/flow';
import {
  Plus,
  Music,
  Mic2,
  Tv,
  Book,
  Film,
  Gamepad,
  MapPin,
  Coffee,
  ShoppingBag,
  Quote,
  Camera,
  Heart,
  Lightbulb,
  Headphones,
} from 'lucide-react';
import { Photo } from './Photo';
export function filled(c: Card) {
  return !!(
    c.title.trim() ||
    c.comment?.trim() ||
    c.subtitle?.trim() ||
    c.image ||
    c.tags?.length ||
    c.rating
  );
}
const icons = {
  song: Music,
  artist: Mic2,
  anime: Tv,
  book: Book,
  movie_tv: Film,
  game: Gamepad,
  place: MapPin,
  food: Coffee,
  product: ShoppingBag,
  quote: Quote,
  moment: Camera,
  person: Heart,
  custom: Lightbulb,
  podcast: Headphones,
};
export function Content({ c, temp, suggest }: { c: Card; temp?: string; suggest?: boolean }) {
  const Icon = icons[c.entityType];
  const alternative = suggest && !filled(c) ? angles(c) : undefined;
  const ink = filled(c) ? seal(c) : '无';
  return (
    <>
      <div className="slipHead">
        <b>{String(c.order + 1).padStart(2, '0')}</b>
        <span>
          {alternative &&
          alternative.word === alternative.pair[0] &&
          question(c).length + alternative.other.length <= 9 ? (
            <>
              最{alternative.word}
              <em
                className={
                  'softHint' + (question(c).length + alternative.other.length <= 7 ? ' short' : '')
                }
              >
                {' '}
                / {alternative.other}
              </em>
              {alternative.suffix}
            </>
          ) : (
            question(c)
          )}
        </span>
        {ink !== '无' && <em className="stamp">{ink}</em>}
      </div>
      <div
        className={
          'slipBody ' +
          (c.entityType === 'quote' ? 'quotation ' : '') +
          (c.image && ['place', 'game', 'moment', 'food', 'custom'].includes(c.entityType)
            ? 'feature'
            : '')
        }
      >
        {c.image ? (
          <div className={'artwork ' + c.entityType}>
            <Photo image={c.image} temp={temp} />
          </div>
        ) : (
          !filled(c) && <Icon className="ghost" strokeWidth={1.4} />
        )}
        <div className="copy">
          {filled(c) ? (
            <>
              {c.title && <h3>{c.entityType === 'quote' ? quoted(c.title) : c.title}</h3>}
              {c.subtitle && <small>{c.subtitle}</small>}
              {c.rating && <div className="stars">{'★'.repeat(c.rating)}</div>}
              {c.comment && <p>{c.comment}</p>}
              {!!c.tags?.length && <div className="tags">{c.tags.map((t) => '#' + t).join('　')}</div>}
              {ink !== '无' && (
                <em aria-hidden className="stamp tinyMark">
                  {ink}
                </em>
              )}
            </>
          ) : (
            <>
              <span className="emptyCue">{memory(c).questions[0]}</span>
              <span className="placeholder">
                <Plus size={16} /> 写下答案
              </span>
            </>
          )}
        </div>
      </div>
    </>
  );
}
