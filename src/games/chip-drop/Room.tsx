/* 칩 낙하 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="machine" aria-label="칩 분류기">
        <p className="brand">아이티스정보통신 출고 분류기</p>
        <div className="board" id="board" aria-hidden="true" />
        {units}
      </section>
    </>
  );
}
