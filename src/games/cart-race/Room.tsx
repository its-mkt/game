/* 구르마 레이스 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="road" aria-label="참가자 구르마">
        <p className="brand">아이티스정보통신 구르마 전용도로</p>
        {units}
      </section>
    </>
  );
}
