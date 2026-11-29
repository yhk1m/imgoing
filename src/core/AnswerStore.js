// © 2026 김용현
// 승인된 예시답안을 한 번 받아 문항 키로 묶어 둔다. 문항 데이터와 따로 받으므로 실패해도 표는 그대로 뜬다.

/** 시트 날짜를 yyyy-MM-dd 로. 시트가 글자를 날짜로 바꿔 「Mon Nov 30 2026 ...」로 올 때가 있다. */
export function normalizeDate(value) {
  const text = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const d = new Date(text);
  if (Number.isNaN(d.getTime())) return text;
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(d);
}

export class AnswerStore {
  /** fetchAnswers: () => Promise<{ ok, answers:[{key,name,content,date}] }>. 시험에서는 가짜를 넣는다. */
  constructor(fetchAnswers) {
    this.fetchAnswers = fetchAnswers;
    this.status = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    this.byKey = new Map();
    this._pending = null;
    this._listeners = new Set();
  }

  /** 상태가 바뀔 때 부른다. 등록을 푸는 함수를 돌려준다. */
  onChange(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _setStatus(status) {
    this.status = status;
    this._listeners.forEach(fn => fn(status));
  }

  load() {
    if (this._pending) return this._pending;
    this._setStatus('loading');
    this._pending = (async () => {
      try {
        const res = await this.fetchAnswers();
        if (!res || !res.ok) throw new Error('답안 받기 실패');
        const byKey = new Map();
        for (const raw of res.answers) {
          const a = { ...raw, date: normalizeDate(raw.date) };
          if (!byKey.has(a.key)) byKey.set(a.key, []);
          byKey.get(a.key).push(a);
        }
        byKey.forEach(list => list.sort((x, y) => String(x.date).localeCompare(String(y.date))));
        this.byKey = byKey;
        this._setStatus('ready');
      } catch {
        this._setStatus('error');
      } finally {
        this._pending = null;
      }
    })();
    return this._pending;
  }

  answersFor(key) {
    return this.byKey.get(key) || [];
  }

  countFor(key) {
    return this.answersFor(key).length;
  }
}
