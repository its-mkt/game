/* 창고 CCTV 무대. 참가자 목록(units)은 공통 틀이 넣는다 */
import type { ReactNode } from 'react';

export default function Room({ units }: { units: ReactNode }) {
  return (
    <>
      <section className="cctv" id="cctv" aria-hidden="true"></section>
      <section className="lineup" aria-label="용의자">
        {units}
      </section>
    </>
  );
}
