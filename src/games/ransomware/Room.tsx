/* 랜섬웨어 해체 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="board" aria-label="감염된 서버">
        <div className="bomb"><p className="digits" id="digits" role="timer" aria-live="off" /><div className="track"><b id="bar" /></div></div>
        <div className="cables" id="cables" />
        <p className="brand">아이티스정보통신 긴급 대응팀</p>
        {units}
      </section>
    </>
  );
}
