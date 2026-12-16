'use client';
import { openDB, IDBPDatabase, type IDBPTransaction } from 'idb';
import { create } from 'zustand';
import { Board, makeBoard, example } from './annual';
import { Photos, sanitizeBoard } from './archive';
type State = {
  board: Board | null;
  years: Record<number, Board>;
  home: boolean;
  demo: boolean;
  photos: Photos;
  degraded: boolean;
  toast: string;
  undo?: () => void;
};
export const useStudio = create<State>(() => ({
  board: null,
  years: {},
  home: true,
  demo: false,
  photos: {},
  degraded: false,
  toast: '',
}));
const read = useStudio.getState,
  set = useStudio.setState;
let db: IDBPDatabase | undefined,
  init: Promise<void> | undefined,
  saveTimer: ReturnType<typeof setTimeout>,
  toastTimer: ReturnType<typeof setTimeout>;
export function notify(toast: string, undo?: () => void) {
  clearTimeout(toastTimer);
  set({ toast, undo });
  toastTimer = setTimeout(() => set({ toast: '', undo: undefined }), undo ? 10000 : 3200);
}
export const hydrate = () => (init ??= start());
async function start() {
  let active = 2026,
    home = true;
  const years: State['years'] = {},
    photos: Photos = Object.create(null);
  try {
    db = await openDB('year-most-studio-db', 1, {
      upgrade(d) {
        d.createObjectStore('boards');
        d.createObjectStore('meta');
        d.createObjectStore('images', { keyPath: 'id' });
      },
    });
    const [saved, images, last, done] = await Promise.all([
      db.getAll('boards'),
      db.getAll('images'),
      db.get('meta', 'activeYear'),
      db.get('meta', 'onboarded'),
    ]);
    for (const row of saved) {
      try {
        const board = sanitizeBoard(row);
        years[board.year] = board;
      } catch {
        set({ degraded: true });
      }
    }
    for (const img of images) photos[img.id] = img.dataUrl;
    active = years[last]?.year ?? 2026;
    home = !done && !years[active]?.cards.some((c) => c.title);
    await db.put('meta', Date.now(), '__probe__');
  } catch {
    set({ degraded: true });
  }
  set({ years, home, photos, board: years[active] || makeBoard(active) });
}
let pending: Board | undefined;
let completed = Promise.resolve();
const dirty = new Set<string>();
const removed = new Set<string>();
function imageKeys(board?: Board) {
  return new Set(
    (board?.cards ?? []).flatMap((c) => (c.image?.localBlobId ? [c.image.localBlobId] : [])),
  );
}

// Compare against every year in the same transaction. Legacy archives may share a photo.
async function removeUnused(ids: string[], tx: IDBPTransaction<unknown, string[], 'readwrite'>) {
  if (!ids.length) return;
  const boards: Board[] = await tx.objectStore('boards').getAll();
  const live = new Set(boards.flatMap((b) => [...imageKeys(b)]));
  await Promise.all(ids.filter((id) => !live.has(id)).map((id) => tx.objectStore('images').delete(id)));
}

export function flush() {
  clearTimeout(saveTimer);
  const board = pending;
  if (!db || !board) return completed;
  pending = undefined;
  try {
    const tx = db.transaction(['boards', 'images', 'meta'], 'readwrite');
    const writes = [
      tx.objectStore('boards').put(board, board.year),
      tx.objectStore('meta').put(board.year, 'activeYear'),
      tx.objectStore('meta').put(1, 'onboarded'),
    ];
    const ids = [...dirty];
    for (const id of ids)
      writes.push(
        tx.objectStore('images').put({ id, dataUrl: read().photos[id], updatedAt: Date.now() }),
      );
    const retired = [...removed];
    completed = Promise.all([...writes, removeUnused(retired, tx), tx.done])
      .then(() => {
        ids.forEach((id) => dirty.delete(id));
        retired.forEach((id) => removed.delete(id));
      })
      .catch(() => set({ degraded: true }));
  } catch {
    set({ degraded: true });
  }
  return completed;
}
export function save(b: Board, message = '', photos?: Photos, now = false) {
  const prev = read();
  const board = { ...b, updatedAt: Date.now(), cards: b.cards.map((c, order) => ({ ...c, order })) };
  const snapshot = prev.demo ? prev.board! : prev.years[b.year] || makeBoard(b.year);
  if (photos) set({ photos: { ...prev.photos, ...photos } });
  set({ board, home: false });
  if (!prev.demo) {
    if (pending && pending.year !== board.year) void flush();
    set({ years: { ...prev.years, [b.year]: board } });
    const next = imageKeys(board);
    const old = imageKeys(prev.years[b.year]);
    for (const id of old) if (!next.has(id)) removed.add(id);
    // Undo restores the retained in-memory image and the board atomically.
    for (const id of next) if (!old.has(id) && read().photos[id]) dirty.add(id);
    if (photos) Object.keys(photos).forEach((id) => dirty.add(id));
    pending = board;
    clearTimeout(saveTimer);
    if (message || now || photos || removed.size) void flush();
    else saveTimer = setTimeout(flush, 320);
  }
  if (message)
    notify(message, () => {
      save(snapshot, '', undefined, true);
      notify('已撤销上一步');
    });
  else if (prev.undo) notify('');
}
let beforeDemo: State | undefined;
export function showDemo() {
  if (!read().board) return;
  beforeDemo = read();
  void flush();
  set({ demo: true, home: false, board: example(beforeDemo.board!.year) });
  notify('');
}
export function leaveDemo(home?: boolean) {
  if (!beforeDemo) return;
  set({
    board: beforeDemo.board,
    home: home ?? beforeDemo.home,
    demo: false,
    photos: beforeDemo.photos,
  });
  beforeDemo = undefined;
  notify('');
}
export function openYear(year: number, home = false) {
  if (read().demo) leaveDemo();
  void flush();
  const current = read().board!;
  if (!current) return;
  const b = read().years[year] ?? { ...makeBoard(year), theme: current.theme };
  if (home || !read().years[year]) {
    set({ board: b, home: true });
    if (read().years[year])
      void db?.put('meta', year, 'activeYear').catch(() => set({ degraded: true }));
  } else save(b, '', undefined, true);
  notify('');
}
