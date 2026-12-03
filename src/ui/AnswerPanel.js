// © 2026 김용현
// 문제 창 아래의 답안 패널: 정답 개념, 객관식 정답, 예시답안 목록, 답안 제보
import { answerKey } from '../core/questionKey.js';
import { confirmedView } from '../core/confirmedAnswer.js';
import { apiPost } from '../core/api.js';
import { savedPassword } from '../core/AdminAuth.js';
import { SITE } from '../config.js';

const MAX_NAME = 20;
const MAKER_NAME = SITE.maker.split(' ').pop();
const MAX_CONTENT = 2000;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * item: 문항, answerStore: AnswerStore, adminMode: 관리자 모드인가
 * 돌려주는 값: 패널 요소. 문제 창이 그림 아래에 붙인다.
 */
export function createAnswerPanel(item, answerStore, adminMode, rec, subject) {
  const key = answerKey(subject, item);
  const panel = el('section', 'answer-panel');

  // 정답 개념: 승인된 답안이 있으면 실선, 기입형의 짧은 답은 그 답이 칩이 된다 (답안을 받은 뒤 다시 그린다)
  const conceptSlot = el('div');
  panel.appendChild(conceptSlot);
  const renderConcepts = () => {
    conceptSlot.textContent = '';
    const view = confirmedView(item, answerStore.status === 'ready' ? answerStore.answersFor(key) : []);
    if (view.concepts.length === 0) return;
    const row = el('div', 'answer-row');
    row.appendChild(el('span', 'answer-label', '정답 개념'));
    const chips = el('span', view.verified ? 'answer-chips' : 'answer-chips concept-unverified');
    view.concepts.forEach(c => chips.appendChild(el('span', 'concept-chip', c)));
    row.appendChild(chips);
    // 관리자가 쓴 답은 「확인」, 방문자가 제보해 승인된 답은 「제보」
    if (view.by) row.appendChild(el('span', 'answer-note', view.by === MAKER_NAME ? `${view.by} 확인` : `${view.by} 제보`));
    else if (!view.verified) row.appendChild(el('span', 'answer-note', '아직 검수하지 않았어요'));
    conceptSlot.appendChild(row);
  };

  // 3개년 표시
  if (rec && rec.state !== 'none') {
    const text = rec.state === 'recent'
      ? '최근 3개년 문항이에요. 이 문항의 답 개념은 이번 시험에 답으로 나오지 않을 가능성이 높아요.'
      : `최근 답으로 나온 개념이 있어요: ${rec.overlaps.map(o => `${o.concept} (${o.years.join(', ')}학년도)`).join(', ')}`;
    panel.appendChild(el('p', 'answer-note answer-recency', text));
  }

  // 객관식 정답: 가렸다가 눌러서 본다
  if (item.답) {
    const row = el('div', 'answer-row');
    row.appendChild(el('span', 'answer-label', '정답'));
    const btn = el('button', 'btn btn-ghost answer-reveal', '정답 보기');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      btn.replaceWith(el('strong', 'answer-key num', String(item.답)));
    });
    row.appendChild(btn);
    panel.appendChild(row);
  }

  // 예시답안 목록
  const listTitle = el('h3', 'answer-label answer-title', '예시답안');
  panel.appendChild(listTitle);
  const list = el('div', 'answer-list');
  panel.appendChild(list);

  const renderList = () => {
    renderConcepts();
    list.textContent = '';
    // 기입형의 짧은 답이 정답 개념 칩이 되었으면 목록은 숨긴다
    const ready = answerStore.status === 'ready';
    const answered = ready ? answerStore.answersFor(key) : [];
    const hideList = answered.length > 0 && !confirmedView(item, answered).showList;
    listTitle.hidden = hideList;
    list.hidden = hideList;
    if (hideList) return;
    if (answerStore.status === 'loading' || answerStore.status === 'idle') {
      list.appendChild(el('p', 'answer-empty', '답안을 불러오고 있어요'));
      return;
    }
    if (answerStore.status === 'error') {
      const box = el('p', 'answer-empty', '답안을 불러오지 못했어요 ');
      const retry = el('button', 'btn btn-ghost', '다시 시도');
      retry.type = 'button';
      retry.addEventListener('click', () => answerStore.load());
      box.appendChild(retry);
      list.appendChild(box);
      return;
    }
    const answers = answerStore.answersFor(key);
    if (answers.length === 0) {
      list.appendChild(el('p', 'answer-empty', '아직 올라온 예시답안이 없어요. 첫 답안을 제보해 보세요.'));
      return;
    }
    answers.forEach(a => {
      const card = el('article', 'answer-card');
      const head = el('header', 'answer-card-head');
      head.appendChild(el('strong', 'answer-name', a.name || '익명'));
      head.appendChild(el('span', 'answer-date num', a.date || ''));
      card.appendChild(head);
      card.appendChild(el('p', 'answer-content', a.content));
      list.appendChild(card);
    });
  };
  renderList();
  const off = answerStore.onChange(renderList);
  panel._dispose = off; // 문제 창이 닫히거나 넘어갈 때 부른다

  panel.appendChild(createForm(key, adminMode, answerStore));
  return panel;
}

function createForm(key, adminMode, answerStore) {
  const wrap = el('div', 'answer-form-wrap');
  const openBtn = el('button', 'btn btn-secondary', adminMode ? '답안 쓰기' : '답안 제보');
  openBtn.type = 'button';
  wrap.appendChild(openBtn);

  const form = el('form', 'answer-form');
  form.hidden = true;

  const nameLabel = el('label', 'answer-field');
  nameLabel.appendChild(el('span', 'answer-field-label', '이름 (비우면 익명으로 실려요)'));
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = MAX_NAME;
  nameInput.autocomplete = 'nickname';
  if (adminMode) nameInput.value = MAKER_NAME;
  nameLabel.appendChild(nameInput);

  const contentLabel = el('label', 'answer-field');
  contentLabel.appendChild(el('span', 'answer-field-label', '답안'));
  const textarea = document.createElement('textarea');
  textarea.rows = 6;
  textarea.maxLength = MAX_CONTENT;
  textarea.required = true;
  contentLabel.appendChild(textarea);

  const notice = el('p', 'answer-notice', adminMode
    ? '바로 사이트에 실려요.'
    : '보내 주신 답안은 확인을 거친 뒤 이름과 함께 실려요.');
  const status = el('p', 'answer-status');
  status.setAttribute('role', 'status');
  const submit = el('button', 'btn btn-primary', adminMode ? '올리기' : '보내기');
  submit.type = 'submit';

  form.append(nameLabel, contentLabel, notice, submit, status);
  wrap.appendChild(form);

  openBtn.setAttribute('aria-expanded', 'false');
  openBtn.addEventListener('click', () => {
    form.hidden = !form.hidden;
    openBtn.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) textarea.focus();
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const content = textarea.value.trim();
    if (!content) {
      status.textContent = '답안을 적어 주세요.';
      return;
    }
    submit.disabled = true;
    status.textContent = '보내고 있어요';
    try {
      const body = adminMode
        ? { action: 'adminAnswer', password: savedPassword(), key, name: nameInput.value, content }
        : { action: 'submitAnswer', key, name: nameInput.value, content };
      const res = await apiPost(body);
      if (!res.ok) throw new Error(res.error || 'failed');
      textarea.value = '';
      status.textContent = adminMode ? '올렸어요.' : '보냈어요. 확인한 뒤 실을게요. 고맙습니다.';
      if (adminMode) answerStore.load();
    } catch {
      status.textContent = '보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요. 적은 내용은 그대로 있어요.';
    } finally {
      submit.disabled = false;
    }
  });

  return wrap;
}
