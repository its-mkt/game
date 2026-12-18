/* 커피 자판기: 번호 버튼을 눌러 게임을 고른다 */
import { useEffect } from 'react';
import { GAMES } from '../common/games';

const href = (id: string) => `${id}/index.html`;

export default function Home() {
  /* 숫자 키로도 고른다 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const game = /^[1-9]$/.test(e.key) && GAMES[Number(e.key) - 1];
      if (game) location.href = href(game.id);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  /* 세 칸짜리 줄이 차도록 빈 칸을 채운다 */
  const empty: number[] = [];
  for (let n = GAMES.length; n % 3; n++) empty.push(n + 1);

  return (
    <main className="machine">
      <header>
        <h1>아이티스 랜덤 게임</h1>
        <p>번호를 누르세요. 누가 걸릴지는 운이 정합니다.</p>
      </header>
      <ol className="window" id="window">
        {GAMES.map((game, i) => (
          <li key={game.id}>
            <a className="item" href={href(game.id)}>
              <img src={`${game.id}/thumb.svg`} alt="" />
              <div>
                <h2>{game.name}</h2>
                <p>{game.desc}</p>
              </div>
              <span className="key">{i + 1}번</span>
            </a>
          </li>
        ))}
        {empty.map((n) => <li key={n} className="soon">{n}번 준비 중</li>)}
      </ol>
      <div className="tray" aria-hidden="true" />
    </main>
  );
}
