/* 어느 화면에서든 목록이나 다른 게임으로 갈 수 있다. 진행 중에 나가도 결과는 저장돼 있어 돌아오면 그대로 나온다 */
import { useEffect, useRef, useState } from 'react';
import { GAMES } from '../common/games';
import { onSound, soundOn, toggleSound } from '../common/thrill';

function SoundButton() {
  const [on, setOn] = useState(soundOn());
  useEffect(() => onSound(setOn), []);
  return (
    <button type="button" className="sound" onClick={toggleSound}>
      {on ? '소리 끄기' : '소리 켜기'}
    </button>
  );
}

function Links({ current }: { current: string }) {
  return (
    <>
      <a className="bar-home" href="../index.html">게임 목록</a>
      <nav aria-label="게임 바로 가기">
        {GAMES.map((g, i) => (
          <a key={g.id} href={`../${g.id}/index.html`} title={g.name} aria-current={g.id === current ? 'page' : undefined}>
            <b>{i + 1}</b>
            <span>{g.name}</span>
          </a>
        ))}
      </nav>
    </>
  );
}

export default function Bar({ current }: { current: string }) {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();

  useEffect(() => {
    /* 넓은 화면으로 바뀌거나 뒤로 가기로 돌아왔을 때 메뉴를 닫는다 */
    const wide = matchMedia('(min-width:861px)');
    wide.addEventListener('change', close);
    addEventListener('pageshow', close);
    return () => {
      wide.removeEventListener('change', close);
      removeEventListener('pageshow', close);
    };
  }, []);

  return (
    <>
      <header className="bar">
        {/* 좁은 화면: 햄버거를 누르면 같은 링크가 사이드바로 나온다 */}
        <button type="button" className="burger" aria-label="메뉴 열기" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
          <i />
        </button>
        <span className="bar-now">{GAMES.find((g) => g.id === current)?.name}</span>
        <Links current={current} />
        <SoundButton />
      </header>
      <dialog className="menu" aria-label="게임 메뉴" ref={menu} onClick={(e) => { if (e.target === menu.current) close(); }}>
        <div className="menu-in">
          <button type="button" className="menu-close" onClick={close}>닫기</button>
          <Links current={current} />
        </div>
      </dialog>
    </>
  );
}
