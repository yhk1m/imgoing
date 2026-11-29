// © 2026 김용현
// 3개년 기출 표시. 임용시험은 최근 3개년에 답으로 나온 개념을 다시 답으로 내지 않는다.
// 문항 목록과 기준 학년도를 받아 문항 키별 상태를 돌려주는 순수 함수다. 표와 모의고사 만들기가 같이 쓴다.
import { questionKey } from './questionKey.js';
import { conceptsOf } from './concepts.js';

/** 기준 학년도 기본값: 데이터의 가장 최근 학년도 + 1. 데이터가 없으면 null. */
export function defaultBaseYear(data) {
  const years = data.map(d => Number(d.학년도)).filter(Number.isFinite);
  return years.length ? Math.max(...years) + 1 : null;
}

export function recentYears(baseYear) {
  return [baseYear - 3, baseYear - 2, baseYear - 1];
}

/** 띄어쓰기, 괄호 안 글, 대소문자를 무시한 견주기용 글자 */
export function normalizeConcept(text) {
  return String(text).replace(/\(.*?\)/g, '').replace(/\s+/g, '').toLowerCase();
}

function aliasMap(aliases) {
  const map = new Map();
  for (const group of aliases) {
    const head = normalizeConcept(group[0]);
    group.forEach(name => map.set(normalizeConcept(name), head));
  }
  return map;
}

/**
 * 돌려주는 값: Map<문항 키, { state, overlaps, unverified }>
 *  state: 'recent'(최근 3개년 문항) | 'overlap'(옛 문항인데 답 개념이 최근 3개년에 답으로 나옴) | 'none'
 *  overlaps: [{ concept: 이 문항에 적힌 개념 글자, years: [그 개념이 답으로 나온 최근 학년도] }]
 *  unverified: 이 판정의 근거에 검수하지 않은 정답 개념이 끼어 있는가
 */
export function computeRecency(data, baseYear, aliases = []) {
  const result = new Map();
  if (!baseYear) return result;
  const years = new Set(recentYears(baseYear));
  const alias = aliasMap(aliases);
  const idOf = concept => {
    const n = normalizeConcept(concept);
    return alias.get(n) || n;
  };

  // 최근 답 개념 모음: 개념 id → { years:Set, unverified:boolean }
  const recentConcepts = new Map();
  for (const item of data) {
    const year = Number(item.학년도);
    if (!years.has(year)) continue;
    for (const concept of conceptsOf(item.정답개념)) {
      const id = idOf(concept);
      if (!recentConcepts.has(id)) recentConcepts.set(id, { years: new Set(), unverified: false });
      const entry = recentConcepts.get(id);
      entry.years.add(year);
      if (!item.개념검수) entry.unverified = true;
    }
  }

  for (const item of data) {
    const year = Number(item.학년도);
    const key = questionKey(item);
    if (years.has(year)) {
      result.set(key, { state: 'recent', overlaps: [], unverified: !item.개념검수 });
      continue;
    }
    if (year >= baseYear) {
      result.set(key, { state: 'none', overlaps: [], unverified: false });
      continue;
    }
    const overlaps = [];
    let unverified = false;
    for (const concept of conceptsOf(item.정답개념)) {
      const entry = recentConcepts.get(idOf(concept));
      if (!entry) continue;
      overlaps.push({ concept, years: [...entry.years].sort((a, b) => a - b) });
      if (entry.unverified || !item.개념검수) unverified = true;
    }
    result.set(key, { state: overlaps.length ? 'overlap' : 'none', overlaps, unverified });
  }
  return result;
}

/** 「최근 3개년 답 개념 빼기」를 켰을 때 목록에서 뺄 문항 키 */
export function keysToExclude(recency) {
  const keys = new Set();
  recency.forEach((value, key) => {
    if (value.state !== 'none') keys.add(key);
  });
  return keys;
}
