'use client';
import { useState, useEffect, useRef } from 'react';
import {
  CircleHelp,
  Database,
  FileUp,
  FileDown,
  PanelsTopLeft,
  ArrowUp,
  RotateCcw,
  Trash2,
  ArrowLeft,
  LockKeyhole,
  Palette,
  Download,
  Layers,
  Eye,
} from 'lucide-react';
import { useStudio, hydrate, save, flush, notify, leaveDemo, openYear, showDemo } from '@/lib/studio';
import { Deck, themes, keys } from '@/lib/annual';
import { backup, sanitizeExportPayload } from '@/lib/archive';
import { Lobby, Setup } from '@/studio/Lobby';
import { Year, Mark, Dialog, download } from '@/studio/ui';
import { Workspace } from '@/studio/Workspace';
import { WinterSwitch, Snowfall } from '@/studio/Winter';
import { DeckRail } from '@/studio/DeckRail';
import { Print } from '@/studio/Print';
type Modal = 'help' | 'data' | 'theme' | 'print' | 'clear' | 'restore' | 'mobile' | 'decks' | '';
export default function Page() {
  const { board: b, home, demo, years, degraded, photos, toast, undo } = useStudio();
  const [modal, open] = useState<Modal>(''),
    [deck, choose] = useState<Deck>();
  const [printId, focusCard] = useState<string>();
  function print(id?: string) {
    focusCard(id);
    open('print');
  }
  const [restore, load] = useState<ReturnType<typeof sanitizeExportPayload>>();
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void hydrate();
    if (window.innerWidth < 768) {
      try {
        if (!sessionStorage.getItem('mobile-most')) {
          open('mobile');
          sessionStorage.setItem('mobile-most', '1');
        }
      } catch {
        open('mobile');
      }
    }
    const persist = () => void flush();
    document.addEventListener('visibilitychange', persist);
    window.addEventListener('beforeunload', persist);
    window.addEventListener('pagehide', persist);
    return () => {
      document.removeEventListener('visibilitychange', persist);
      window.removeEventListener('beforeunload', persist);
      window.removeEventListener('pagehide', persist);
    };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [home, demo, b?.year]);
  const close = () => open('');
  function lobby() {
    if (demo) leaveDemo(true);
    else {
      void flush();
      useStudio.setState({ home: true });
    }
    close();
  }
  function resume() {
    if (!b) return;
    save(b, '', undefined, true);
    close();
  }
  async function exportJSON() {
    await flush();
    if (!b) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(backup(b, photos))], { type: 'application/json' }),
    );
    download(url, 'MOST-' + b.year + '.json');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    close();
  }
  const has = b && years[b.year];
  return (
    <div className="app" data-theme={home ? 'editorial-paper' : b?.theme}>
      <header>
        <div className="wrap nav">
          <button className="logo" aria-label="返回精选榜单" onClick={lobby}>
            <Mark />
            <span>年度之最</span>
          </button>
          <nav>
            {demo ? (
              <button onClick={() => leaveDemo()}>
                <ArrowLeft />
                退出示例
              </button>
            ) : (
              <Year value={b?.year || 2026} onChange={(y) => openYear(y, home)} />
            )}
            {home ? (
              <>
                <button aria-label="使用指南" onClick={() => open('help')}>
                  <CircleHelp />
                  <span>使用指南</span>
                </button>
                <button
                  aria-label={has ? '数据管理' : '导入备份'}
                  onClick={() => (has ? open('data') : file.current?.click())}
                >
                  {has ? <Database /> : <FileUp />}
                  <span>{has ? '数据管理' : '导入备份'}</span>
                </button>
                {has && (
                  <button className="solid" onClick={resume}>
                    <PanelsTopLeft />
                    我的看板
                  </button>
                )}
              </>
            ) : (
              <>
                <button className="railTrigger" aria-label="换榜单" onClick={() => open('decks')}>
                  <Layers />
                  <span>榜单目录</span>
                </button>
                <button aria-label="切换主题" onClick={() => open('theme')}>
                  <Palette />
                  <span>主题</span>
                </button>
                {!demo && (
                  <button aria-label="数据管理" onClick={() => open('data')}>
                    <Database />
                    <span>数据管理</span>
                  </button>
                )}
                <button className="cta" aria-label="导出海报" onClick={() => print()}>
                  <Download />
                  <span>导出海报</span>
                </button>
              </>
            )}
          </nav>
        </div>
      </header>
      {degraded && (
        <aside>
          浏览器无法保存更改，请在离开前 <button onClick={exportJSON}>下载本年备份</button>
        </aside>
      )}
      {home ? (
        <Lobby choose={choose} resume={has ? resume : undefined} />
      ) : (
        b && (
          <>
            {demo && (
              <aside>
                示例模式 · 修改不会写入你的看板 <button onClick={lobby}>开始自己的榜单 →</button>
              </aside>
            )}
            {b.winter && <Snowfall />}
            <Workspace
              panel={open}
              print={print}
              key={b.id}
              board={b}
              choose={choose}
              clear={() => open('clear')}
            />
            {modal === 'decks' && (
              <Dialog kind="drawer" title="榜单目录" close={close}>
                <DeckRail
                  board={b}
                  choose={(d) => {
                    close();
                    choose(d);
                  }}
                />
              </Dialog>
            )}
          </>
        )
      )}
      <footer className="wrap">
        <span>
          <LockKeyhole size={14} /> 无需登录 · 数据仅保存在本机
        </span>
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          回到顶部 <ArrowUp size={15} />
        </button>
      </footer>
      <input
        hidden
        type="file"
        ref={file}
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            load(sanitizeExportPayload(JSON.parse(await f.text())));
            open('restore');
          } catch {
            close();
            notify('备份格式错误或图片缺失，请检查文件');
          }
        }}
      />
      {deck && b && <Setup key={deck.id} deck={deck} board={b} close={() => choose(undefined)} />}
      {modal === 'mobile' && (
        <Dialog kind="mobileNote" title="欢迎来到 MOST" close={close}>
          <div className="fields">
            <p>
              推荐在电脑或平板上排版，画面更宽，看细节也更方便。欢迎继续在手机上填写、搜图和导出海报。
            </p>
            <button className="cta" onClick={close}>
              继续使用手机版
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'help' && (
        <Dialog title="使用指南" close={close}>
          <div className="fields guide">
            <h3>01　选一份榜单</h3>
            <p>
              选好年份和榜单，写下名字。点击刊头随时可改署名和寄语。每次保存后，下次都能在本机接着填。
            </p>
            <h3>02　给这一年颁奖</h3>
            <p>
              点开题目搜作品或上传照片，写一句颁奖词。点「整理」调整顺序。写完一张就能翻阅年刊，也可以抽一条灵感，自己出题。
            </p>
            <h3>03　把海报带走</h3>
            <p>
              切换主题，导出整份榜单或一张单卡。换设备前记得下载 JSON 备份，清理浏览器数据会清除记录。
            </p>
            <button
              className="cta"
              onClick={() => {
                close();
                showDemo();
              }}
            >
              <Eye />
              查看示例
            </button>
          </div>
        </Dialog>
      )}
      {b && modal === 'data' && (
        <Dialog title="数据管理" close={close}>
          <div className="fields">
            <p>
              备份包含 {b.year} 年的全部条目和上传的原始配图。隐私滤镜只用于展示和海报，请妥善保管备份。
            </p>
            <button className="solid" onClick={exportJSON}>
              <FileDown />
              导出 JSON 备份
            </button>
            <button className="outline" onClick={() => file.current?.click()}>
              <FileUp />
              从备份恢复
            </button>
            <button
              onClick={() => {
                close();
                showDemo();
              }}
            >
              <Eye />
              试用示例看板
            </button>
            <button className="danger" onClick={() => open('clear')}>
              <Trash2 />
              清空已填内容
            </button>
          </div>
        </Dialog>
      )}
      {b && modal === 'clear' && (
        <Dialog title="清空填写内容？" close={close}>
          <div className="fields">
            <p>将移除 {b.year} 年看板上的答案和配图。保留题目、顺序、署名和寄语。</p>
            <button
              className="cta"
              onClick={() => {
                save(
                  {
                    ...b,
                    cards: b.cards.map((c) => ({
                      ...c,
                      title: '',
                      subtitle: '',
                      comment: '',
                      tags: [],
                      stamp: undefined,
                      rating: undefined,
                      image: undefined,
                      catalogMeta: undefined,
                    })),
                  },
                  '已清空填写内容',
                );
                close();
              }}
            >
              确认清空
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'restore' && restore && (
        <Dialog title="导入年度备份" close={close}>
          <div className="fields">
            <p>
              即将恢复「{restore.board.boardTitle}」中的 {restore.board.cards.length} 个条目。
              {years[restore.board.year] ? '将覆盖该年份原有的看板。' : '其他年份不受影响。'}
            </p>
            <button
              className="cta"
              onClick={() => {
                save(restore.board, '已恢复备份', restore.photos);
                load(undefined);
                close();
              }}
            >
              确认恢复 {restore.board.year} 年
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'theme' && b && (
        <Dialog title="选择视觉主题" close={close}>
          <WinterSwitch board={b} />
          <div className="themes">
            {keys(themes).map((t) => (
              <button
                key={t}
                data-theme={t}
                aria-pressed={t === b.theme}
                onClick={() => {
                  save({ ...b, theme: t }, '', undefined, true);
                  close();
                }}
              >
                <Mark />
                <span>{themes[t]}</span>
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {b && modal === 'print' && (
        <Print
          board={b}
          initial={printId}
          manage={demo ? undefined : () => open('data')}
          close={close}
        />
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
          {undo && (
            <button onClick={undo}>
              <RotateCcw size={15} />
              撤销
            </button>
          )}
        </div>
      )}
    </div>
  );
}
