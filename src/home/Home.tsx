/* 오락실 게임기: 화면 속 목록에서 번호를 눌러 게임을 고른다 */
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

  /* 네 칸짜리 줄이 차도록 빈 칸을 채운다 */
  const empty: number[] = [];
  for (let n = GAMES.length; n % 4; n++) empty.push(n + 1);

  return (
    <main className="machine">
      <header className="marquee">
        <h1>아이티스 랜덤 게임</h1>
      </header>
      <div className="bezel">
        <div className="screen">
          <p className="insert">번호를 누르세요. 누가 걸릴지는 운이 정합니다.</p>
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
        </div>
      </div>
      <div className="panel" aria-hidden="true">
        <i className="stick" />
        <span className="buttons"><i /><i /><i /></span>
      </div>
      <div className="coin" aria-hidden="true"><i /><i /></div>
    </main>
  );
}
