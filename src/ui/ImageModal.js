import { imageFileName } from '../core/questionKey.js';
import { SUBJECT_DIR, subjectLabel } from '../config.js';
import { icon } from './icons.js';
import { createAnswerPanel } from './AnswerPanel.js';
import { favoriteButtonHtml } from './favoriteButton.js';

// 탐색 상태
let _navSubject = '';
let _navList = [];
let _navIndex = -1;

// 답안 패널
let _answerStore = null;
let _adminMode = false;
let _panel = null;
let _recencyOf = () => null;
let _favorites = null; // { keyOf(item), has(item), toggle(key) }

export function setFavoriteContext(fav) {
  _favorites = fav;
}

export function setRecencyLookup(fn) {
  _recencyOf = fn;
}

/** App 이 한 번 부른다. */
export function setAnswerContext(answerStore, adminMode) {
  _answerStore = answerStore;
  _adminMode = adminMode;
}

function disposePanel() {
  if (_panel && _panel._dispose) _panel._dispose();
  _panel = null;
}

function appendInfoAndPanel(body, labelText, item, subject) {
  const info = document.createElement('div');
  info.className = 'modal-info';
  const text = document.createElement('span');
  text.textContent = labelText;
  info.appendChild(text);
  if (item && _favorites) {
    info.insertAdjacentHTML('afterbegin', favoriteButtonHtml(_favorites.keyOf(item), _favorites.has(item), 'btn-fav-modal'));
    info.querySelector('.btn-fav').addEventListener('click', e => _favorites.toggle(e.currentTarget.dataset.favKey));
  }
  body.appendChild(info);
  if (item && _answerStore) {
    _panel = createAnswerPanel(item, _answerStore, _adminMode, _recencyOf(item), subject);
    body.appendChild(_panel);
  }
}

export function renderModal() {
  return `
    <div id="imageModal" class="modal" role="dialog" aria-modal="true" aria-label="문제 보기">
      <button class="modal-close" id="modalClose" aria-label="닫기">${icon.close(24)}</button>
      <button class="modal-nav modal-nav-prev" id="modalPrev" aria-label="이전 문제">${icon.chevronLeft(28)}</button>
      <button class="modal-nav modal-nav-next" id="modalNext" aria-label="다음 문제">${icon.chevronRight(28)}</button>
      <div class="modal-content" id="modalContent">
        <div id="modalBody"></div>
      </div>
    </div>
  `;
}

export function bindModalEvents() {
  const modal = document.getElementById('imageModal');
  const closeBtn = document.getElementById('modalClose');

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('modalPrev').addEventListener('click', () => navigate(-1));
  document.getElementById('modalNext').addEventListener('click', () => navigate(1));

  document.addEventListener('keydown', e => {
    if (modal.style.display !== 'block') return;
    if (e.key === 'Escape') closeModal();
    // 답안을 적는 중에는 화살표로 문항을 넘기지 않는다
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    if (e.key === 'ArrowLeft') navigate(-1);
    if (e.key === 'ArrowRight') navigate(1);
  });

  document.getElementById('modalContent').addEventListener('click', e => e.stopPropagation());
}

/** 탐색 가능한 목록 설정 */
export function setNavList(subject, list) {
  _navSubject = subject;
  _navList = list;
}

export function showImage(currentSubject, year, category, seq) {
  _navIndex = _navList.findIndex(item =>
    String(item.학년도) === String(year) &&
    String(item.분류) === String(category) &&
    String(item.일련) === String(seq)
  );
  _showCurrent(currentSubject, year, category, seq);
}

function _showCurrent(subject, year, category, seq) {
  disposePanel();
  const modal = document.getElementById('imageModal');
  const body = document.getElementById('modalBody');

  modal.style.display = 'block';
  document.body.style.overflow = 'hidden';
  body.innerHTML = '<div class="modal-loading"><div class="spinner"></div>문제를 불러오고 있어요</div>';

  // 네비게이션 버튼 표시/숨김
  document.getElementById('modalPrev').style.display = _navIndex > 0 ? '' : 'none';
  document.getElementById('modalNext').style.display = _navIndex < _navList.length - 1 ? '' : 'none';

  const dir = SUBJECT_DIR[subject] || subject;
  const basePath = `${import.meta.env.BASE_URL}images/${encodeURIComponent(dir)}`;
  const fileName = imageFileName(year, category, seq);
  const item = _navList[_navIndex];
  const number = item ? item.번호 : seq;
  const typeLabel = item && item.유형 ? ` (${item.유형}, ${item.배점}점)` : '';
  const label = `${subjectLabel(subject)}  ${year}학년도 ${category} ${number}번${typeLabel}`;
  const counter = _navList.length > 0 ? `  ${_navIndex + 1} / ${_navList.length}` : '';

  const img = new Image();
  img.className = 'modal-image';
  img.alt = '문제 이미지';

  img.onload = () => {
    body.innerHTML = '';
    body.appendChild(img);
    appendInfoAndPanel(body, label + counter, item, subject);
  };

  img.onerror = () => {
    const pngImg = new Image();
    pngImg.className = 'modal-image';
    pngImg.alt = '문제 이미지';
    pngImg.onload = () => {
      body.innerHTML = '';
      body.appendChild(pngImg);
      appendInfoAndPanel(body, label + counter, item, subject);
    };
    pngImg.onerror = () => {
      body.innerHTML = `
        <div class="modal-error">
          <strong>이 문제의 그림이 아직 없어요</strong>
          <span>오류 제보로 알려 주시면 채워 넣을게요.</span>
          <small>images/${dir}/${fileName}.webp</small>
        </div>
      `;
    };
    pngImg.src = `${basePath}/${encodeURIComponent(fileName)}.png`;
  };

  img.src = `${basePath}/${encodeURIComponent(fileName)}.webp`;
}

function navigate(dir) {
  const newIndex = _navIndex + dir;
  if (newIndex < 0 || newIndex >= _navList.length) return;
  _navIndex = newIndex;
  const item = _navList[_navIndex];
  _showCurrent(_navSubject, item.학년도, item.분류, item.일련);
}

function closeModal() {
  disposePanel();
  document.getElementById('imageModal').style.display = 'none';
  document.body.style.overflow = '';
}
