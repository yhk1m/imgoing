// © 2026 김용현
// 모의고사 문제지의 쪽 배치. 그리기(jsPDF)와 떼어 Node 에서 시험할 수 있게 둔다.

/** 쪽 너비 문항으로 보는 그림 너비(px). 한 단 문항은 931px, 쪽 너비 문항은 1806~1873px 이다. */
export const WIDE_PX = 1200;

/** 넣을 자리보다 이만큼까지 길면 자르지 않고 줄인다 (1.1 = 10% 넘침까지) */
export const SHRINK_LIMIT = 1.1;

/**
 * 그림 하나를 어떻게 넣을지 정한다.
 * size: { w, h } (px), col: { w, h } 한 단의 쓸 수 있는 크기(mm), gutter: 단 사이 간격(mm)
 * 돌려주는 값: { wide, maxPiecePx } maxPiecePx 가 0 이면 자르지 않는다(넘치면 줄인다).
 */
export function pieceRule(size, col, gutter) {
  const wide = size.w > WIDE_PX;
  const targetW = wide ? col.w * 2 + gutter : col.w;
  const hAtTarget = targetW * size.h / size.w;
  if (hAtTarget <= col.h * SHRINK_LIMIT) return { wide, maxPiecePx: 0 };
  return { wide, maxPiecePx: Math.floor(col.h * size.w / targetW) };
}

/**
 * 잘라 놓은 조각 목록으로 쪽 배치를 정한다.
 * pieces: [{ w, h, wide, cont, extra }]
 *   w, h: px, wide: 쪽 너비로 놓는가, cont: 앞 조각에 이어지는 조각인가, extra: 그림 아래에 남길 높이(mm, 출처 줄)
 * col: { w, h } 한 단의 쓸 수 있는 크기(mm), gap: 문항 사이 간격(mm), gutter: 단 사이 간격(mm)
 * 돌려주는 값: [{ page, col: 0|1|'wide', x, y, w, h }] (mm, x 는 단 왼쪽 끝에서, wide 는 쪽 왼쪽 끝에서 잰 값)
 *
 * 규칙
 * - 한 단 문항은 왼쪽 단, 오른쪽 단, 다음 쪽 순서로 쌓는다.
 * - 쪽 너비 문항은 쪽 너비 문항끼리만 한 쪽에 위아래로 쌓는다. 단 문항과 한 쪽에 섞지 않는다.
 * - 이어지는 조각은 다음 단(쪽 너비면 다음 쪽) 맨 위에서 시작한다.
 * - 자리보다 조금 긴 그림은 높이에 맞춰 줄이고 가운데에 둔다.
 */
export function planLayout(pieces, col, gap, gutter) {
  const fullW = col.w * 2 + gutter;
  const out = [];
  let page = 0;
  let mode = null;   // 지금 쪽의 종류: null(빈 쪽) | 'cols' | 'wide'
  let column = 0;
  let y = 0;

  const newPage = () => { page += 1; mode = null; column = 0; y = 0; };
  const nextColumn = () => {
    if (column === 0) { column = 1; y = 0; } else newPage();
  };

  pieces.forEach(p => {
    const extra = p.extra || 0;
    if (p.wide) {
      if (mode === 'cols' || (mode === 'wide' && p.cont)) newPage();
      let w = fullW;
      let h = fullW * p.h / p.w;
      if (h + extra > col.h) { h = col.h - extra; w = h * p.w / p.h; }
      if (mode === 'wide' && y + h + extra > col.h) newPage();
      out.push({ page, col: 'wide', x: (fullW - w) / 2, y, w, h });
      mode = 'wide';
      y += h + extra + gap;
      return;
    }

    if (mode === 'wide') newPage();
    let w = col.w;
    let h = col.w * p.h / p.w;
    if (h + extra > col.h) { h = col.h - extra; w = h * p.w / p.h; }
    if (p.cont && y > 0) nextColumn();
    else if (y > 0 && y + h + extra > col.h) nextColumn();
    out.push({ page, col: column, x: (col.w - w) / 2, y, w, h });
    mode = 'cols';
    y += h + extra + gap;
  });
  return out;
}

/**
 * 긴 그림을 자를 줄(px)을 고른다. 한 조각이 maxPx 를 넘지 않게, 자를 곳은 글자가 없는 줄에서 찾는다.
 * blankAt(y): 그 줄에 글자가 없으면 true
 * 돌려주는 값: 조각 경계 [0, ..., H]
 */
export function findCuts(H, maxPx, blankAt) {
  const cuts = [0];
  let start = 0;
  while (H - start > maxPx) {
    const limit = start + maxPx;
    const floor = start + Math.floor(maxPx * 0.6);
    let cut = limit;
    for (let yy = limit; yy > floor; yy--) {
      if (blankAt(yy)) { cut = yy; break; }
    }
    cuts.push(cut);
    start = cut;
  }
  cuts.push(H);
  return cuts;
}
