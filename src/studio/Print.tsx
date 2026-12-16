import { Flow } from './Flow';
import { SnowCap, Friends } from './Winter';
import { SlidersHorizontal, Eye, ZoomIn, ZoomOut } from 'lucide-react';
import { printFonts } from '@/lib/print-fonts';
import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Database,
  Check,
  ScrollText,
  RectangleVertical,
  RectangleHorizontal,
  SquareUserRound,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Board, keys, question, themes } from '@/lib/annual';
import { Mark, Dialog, download } from './ui';
import { Content, filled } from './CardFace';
const formats = { long: '高清长图', portrait: '竖版 3:4', landscape: '宽屏 16:9', single: '单卡特写' };
type Format = keyof typeof formats;
const outputScale = (width: number, height: number) =>
  Math.min(2, Math.sqrt(15400000 / (width * height)), 16000 / height);
const useCases = { long: '完整收藏', portrait: '社交平台', landscape: '电脑壁纸', single: '分享一条' };
const shape = {
  long: ScrollText,
  portrait: RectangleVertical,
  landscape: RectangleHorizontal,
  single: SquareUserRound,
};
export function Print({
  board: b,
  close,
  initial,
  manage,
}: {
  board: Board;
  close: () => void;
  initial?: string;
  manage?: () => void;
}) {
  const [theme, skin] = useState(b.theme);
  const [winter, snow] = useState(!!b.winter);
  const [balance, even] = useState(true);
  const [marks, stamp] = useState(true);
  const [lanes, spread] = useState(2);
  const [format, pick] = useState<Format>(initial ? 'single' : 'long'),
    [qr, toggle] = useState(true),
    [only, restrict] = useState(b.cards.some(filled)),
    [id, choose] = useState(initial ?? (b.cards.find(filled) || b.cards[0])?.id);
  const [page, go] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState('');
  const [settings, configure] = useState(false),
    [magnified, magnify] = useState(false);
  const poster = useRef<HTMLDivElement>(null),
    viewport = useRef<HTMLDivElement>(null);
  const [zoom, scale] = useState(0.35),
    [height, setHeight] = useState(0);
  const cards =
    format === 'single'
      ? b.cards.filter((c) => c.id === id)
      : b.cards.filter((c) => !only || filled(c));
  const per = format === 'long' ? cards.length || 1 : 12;
  const pages = Math.ceil(cards.length / per);
  const current = cards.slice(page * per, (page + 1) * per);
  const longColumns = Math.min(lanes, Math.max(1, current.length));
  const width = {
    portrait: 1080,
    landscape: 1600,
    long: [0, 680, 920, 1230][longColumns],
    single: 680,
  }[format];
  const factor = outputScale(width, height);
  const fixed = format === 'portrait' || format === 'landscape';
  const columns =
    format === 'single'
      ? 1
      : format === 'long'
        ? longColumns
        : format === 'portrait'
          ? current.length <= 3
            ? 1
            : current.length <= 7
              ? 2
              : 3
          : Math.min(4, current.length);
  useEffect(() => {
    if (!poster.current || !viewport.current) return;
    const target = poster.current,
      frame = viewport.current;
    const resize = new ResizeObserver(() => {
      const ratio = magnified
        ? Math.min(1.2, (2 * (frame.clientWidth - 32)) / width)
        : Math.min(
            (frame.clientWidth - 32) / width,
            (frame.clientHeight - 32) /
              Math.min(target.offsetHeight, format === 'long' ? width * 1.25 : target.offsetHeight),
          );
      scale(Math.max(0.1, ratio));
      setHeight(target.offsetHeight);
    });
    const area = target.querySelector<HTMLElement>('.sheetArea')!;
    const flow = target.querySelector<HTMLElement>('.sheets')!;
    // Scale the complete composition in fixed frames, never stretch individual cards.
    const fit = new ResizeObserver(() => {
      flow.style.transform =
        fixed && flow.offsetHeight
          ? 'scale(' + Math.min(1, area.clientHeight / flow.offsetHeight) + ')'
          : 'none';
    });
    fit.observe(area);
    fit.observe(flow);
    resize.observe(target);
    resize.observe(frame);
    return () => {
      resize.disconnect();
      fit.disconnect();
    };
  }, [width, cards.length, format, magnified, fixed]);
  useEffect(() => {
    viewport.current?.scrollTo(0, 0);
    warn('');
  }, [format, lanes, page, theme, id, only, winter, balance, marks, qr]);
  async function output() {
    const node = poster.current;
    if (!node) return;
    warn('');
    configure(false);
    wait(true);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.all(Array.from(node.querySelectorAll('img')).map((el) => el.decode()));
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      if (node.querySelector('[data-pending]')) {
        warn('图片正在处理，请稍后再试。');
        return;
      }
      if (node.querySelector('[data-failed]')) {
        warn('存在加载失败的配图，请先移除或更换。');
        return;
      }
      const { domToPng } = await import('modern-screenshot');
      const h = node.offsetHeight;
      const factor = outputScale(width, h);
      if (factor < 0.35) {
        warn('内容太长，请改用分页画幅。');
        return;
      }
      const png = await domToPng(node, {
        width,
        height: h,
        scale: factor,
        backgroundColor: getComputedStyle(node).backgroundColor,
        font: await printFonts(),
      });
      if (png.length < 1000) throw Error();
      download(png, 'MOST-' + b.year + '-' + format + '-' + (page + 1) + '.png');
    } catch {
      warn('导出失败，请检查配图是否已加载，或尝试其他画幅。');
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      title="海报工坊"
      kind="print"
      close={() => {
        if (!busy) close();
      }}
    >
      <div className={'printBody' + (settings ? ' configuring' : '')}>
        <div className="viewSelector">
          <button disabled={busy} aria-pressed={!settings} onClick={() => configure(false)}>
            <Eye size={17} />
            海报预览
          </button>
          <button disabled={busy} aria-pressed={settings} onClick={() => configure(true)}>
            <SlidersHorizontal size={17} />
            导出设置
          </button>
        </div>
        <div className="viewPane">
          <div className="stage" ref={viewport}>
            {current.length ? (
              <div className="previewFrame" style={{ width: width * zoom, height: height * zoom }}>
                <div style={{ transform: 'scale(' + zoom + ')', transformOrigin: '0 0', width }}>
                  <div
                    className={
                      'poster ' +
                      format +
                      (winter ? ' winter' : '') +
                      (marks ? '' : ' unmarked') +
                      (columns === 1 ? ' oneLane' : '')
                    }
                    style={{ width }}
                    ref={poster}
                    data-theme={theme}
                  >
                    <div className="imprint">
                      <Mark />
                      <span>{b.year}　/　YEAR IN REVIEW</span>
                    </div>
                    <div className="posterTitle">
                      <div className="titleBlock">
                        <h1>{b.boardTitle}</h1>
                        {b.bio && <p>{b.bio}</p>}
                      </div>
                      {winter && <img className="printFlight" alt="" src="/winter/sleigh.webp" />}
                    </div>
                    <div className="sheetArea">
                      <Flow className="sheets" columns={columns} balance={balance}>
                        {current.map((c) => (
                          <article
                            key={c.id}
                            className={'slip ' + c.mood + (c.size === 'wide' ? ' wide' : '')}
                          >
                            {winter && <SnowCap />}
                            <Content c={c} />
                          </article>
                        ))}
                      </Flow>
                    </div>
                    <div className="source">
                      <div className="byline">
                        {b.authorName && <b>{b.authorName}</b>}
                        <span>MOST · {b.year} 年度特刊</span>
                      </div>
                      {winter && <Friends />}
                      {qr && (
                        <div className="invitation">
                          <span>
                            扫码制作你的年度之最<small>most-of-year.cc</small>
                          </span>
                          <QRCodeSVG marginSize={4} value="https://most-of-year.cc" size={88} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p>没有可导出的卡片</p>
            )}
          </div>
          <div className="previewTools">
            <button
              onClick={() => {
                magnify(!magnified);
                viewport.current?.scrollTo(0, 0);
              }}
            >
              {magnified ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
              {magnified ? '还原' : '放大'}
            </button>
            {!!height && current.length > 0 && (
              <small>
                {Math.round(width * factor)} × {Math.round(height * factor)} px
              </small>
            )}
            {pages > 1 ? (
              <div className="line">
                <button aria-label="上一页" disabled={busy || !page} onClick={() => go(page - 1)}>
                  <ChevronLeft />
                </button>
                {page + 1} / {pages}
                <button
                  aria-label="下一页"
                  disabled={busy || page + 1 >= pages}
                  onClick={() => go(page + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            ) : (
              <span>
                {formats[format]} · {current.length} 张卡片
              </span>
            )}
          </div>
        </div>
        <fieldset className="fields" disabled={busy}>
          <b className="sectionLabel">
            <i>01</i>选择画幅
          </b>
          <div className="options">
            {keys(formats).map((f) => {
              const Icon = shape[f];
              return (
                <button
                  aria-pressed={f === format}
                  key={f}
                  onClick={() => {
                    pick(f);
                    go(0);
                    warn('');
                    magnify(false);
                    viewport.current?.scrollTo(0, 0);
                  }}
                >
                  <Icon size={21} />
                  <span>
                    <strong>{formats[f]}</strong>
                    <small>{useCases[f]}</small>
                  </span>
                </button>
              );
            })}
          </div>
          {format === 'long' && (
            <div className="laneOptions">
              {[1, 2, 3].map((n) => (
                <button key={n} aria-pressed={lanes === n} onClick={() => spread(n)}>
                  {n} 列
                </button>
              ))}
            </div>
          )}
          <b className="sectionLabel">
            <i>02</i>海报主题<small>仅本次导出</small>
          </b>
          <div className="printThemes">
            {keys(themes).map((t) => (
              <button key={t} data-theme={t} aria-pressed={theme === t} onClick={() => skin(t)}>
                <i />
                {themes[t]}
                {theme === t && <Check size={14} />}
              </button>
            ))}
          </div>
          <b className="sectionLabel">
            <i>03</i>版面细节
          </b>
          <div className="printSwitches">
            <label>
              <input type="checkbox" checked={winter} onChange={() => snow(!winter)} />
              圣诞特效
            </label>
            <label>
              <input type="checkbox" checked={marks} onChange={() => stamp(!marks)} />
              情绪印章
            </label>
            {columns > 1 && (
              <label>
                <input type="checkbox" checked={balance} onChange={() => even(!balance)} />
                平衡列尾
              </label>
            )}
            {format === 'single' ? (
              <label>
                选择单卡
                <select aria-label="选择单卡" value={id} onChange={(e) => choose(e.target.value)}>
                  {b.cards.map((c) => (
                    <option value={c.id} key={c.id}>
                      {question(c)} · {c.title || '待填写'}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={() => {
                    restrict(!only);
                    go(0);
                  }}
                />
                仅导出已填卡片
              </label>
            )}
            <label>
              <input type="checkbox" checked={qr} onChange={() => toggle(!qr)} />
              附带站点二维码
            </label>
          </div>
          {fixed && <small>每页最多 12 张，长文会精简。想保留全文，请选高清长图。</small>}
          {manage && (
            <button className="backupButton" onClick={manage}>
              <Database size={16} />
              备份与恢复
            </button>
          )}
          <button className="outline review" onClick={() => configure(false)}>
            查看预览
          </button>
        </fieldset>
        <div className="savePoster">
          {error && <p role="alert">{error}</p>}
          <button className="cta" disabled={!cards.length || busy} onClick={output}>
            <Download size={18} />
            {busy ? '生成中…' : pages > 1 ? '下载本页 PNG' : '下载高清 PNG'}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
