/* 결재 올립니다의 결재함. 누가 반려인지는 추첨(common/draw.js)에서 이미 정해졌고, 여기서는 여는 순서만 관리한다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;

  function createTray(result) {
    const waiting = new Set(result.safe.concat(result.payers));
    const payers = new Set(result.payers);
    let found = 0;
    return {
      waiting: () => [...waiting],
      /* 서류 하나를 결재한다. 순서가 어떻든 결과는 같다 */
      open(name) {
        if (!waiting.delete(name)) return null;
        const rejected = payers.has(name);
        if (rejected) found++;
        return { rejected, finished: found === payers.size };
      },
      /* 남은 서류가 전부 반려로 확정됐는지 (남은 수 = 남은 물주 수) */
      settled: () => waiting.size === payers.size - found
    };
  }

  if (isNode) module.exports = { createTray };
  else root.ApprovalGame = { createTray };
})(globalThis);
