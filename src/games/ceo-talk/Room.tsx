/* 대표님 면담 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="office" id="office" aria-label="참가자 자리">
        <div className="wall"><p className="brand"><span>아이티스</span><span>정보통신</span></p><div className="door" id="door"><span>210호</span></div></div>
        {units}
      </section>
    </>
  );
}
