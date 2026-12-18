/* 전화 돌리기 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="board" id="board" aria-label="참가자 전화기">
        <div className="rage"><span>고객 분노</span><i><b id="rageBar" /></i><span id="rageText">0%</span></div>
        {units}
      </section>
    </>
  );
}
