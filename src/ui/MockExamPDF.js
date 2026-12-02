import { jsPDF } from 'jspdf';
import { imageFileNameOf } from '../core/questionKey.js';
import { SITE, SUBJECT_DIR, subjectLabel as displayName } from '../config.js';
import { planLayout, pieceRule, findCuts } from './mockLayout.js';

// ── 한글 폰트 캐시 ──
let _fontCache = null;

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)));
  }
  return btoa(chunks.join(''));
}

async function loadFontData() {
  if (_fontCache) return _fontCache;
  const baseUrl = import.meta.env.BASE_URL;
  const [regularResp, boldResp] = await Promise.all([
    fetch(`${baseUrl}fonts/NanumGothic-Regular.ttf`),
    fetch(`${baseUrl}fonts/NanumGothic-Bold.ttf`)
  ]);
  const [regularBuf, boldBuf] = await Promise.all([
    regularResp.arrayBuffer(),
    boldResp.arrayBuffer()
  ]);
  _fontCache = {
    regular: arrayBufferToBase64(regularBuf),
    bold: arrayBufferToBase64(boldBuf)
  };
  return _fontCache;
}

function registerFont(doc, fontData) {
  doc.addFileToVFS('NanumGothic-Regular.ttf', fontData.regular);
  doc.addFont('NanumGothic-Regular.ttf', 'NanumGothic', 'normal');
  doc.addFileToVFS('NanumGothic-Bold.ttf', fontData.bold);
  doc.addFont('NanumGothic-Bold.ttf', 'NanumGothic', 'bold');
}

// A4 layout constants (mm)
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 15;
const COL_GAP = 5;
const COL_W = (PAGE_W - MARGIN * 2 - COL_GAP) / 2; // ~87.5mm
const HEADER_H = 12;
const USABLE_H = PAGE_H - MARGIN * 2 - HEADER_H;
const ITEM_GAP = 3.5;
const KICE_SOURCE_TEXT = '출처 : 한국교육과정평가원';
const KICE_SOURCE_URL = 'https://www.kice.re.kr/boardCnts/list.do?boardID=1500212&searchStr=&m=030306&s=kice';
const SITE_URL_TEXT = 'https://IMGOing.bgnl.kr'; // 문항 사이 간격
const COL = { w: COL_W, h: USABLE_H };

// 쪽 머리의 사이트 QR (public/qr-imgoing.png, https://imgoing.bgnl.kr). 못 받으면 주소만 적는다.
let _qrData = null;

async function loadQr() {
  if (_qrData) return _qrData;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}qr-imgoing.png`);
    if (!res.ok) return null;
    return `data:image/png;base64,${arrayBufferToBase64(await res.arrayBuffer())}`;
  } catch {
    return null;
  }
}

/** timestamp for filenames: YYYYMMDD_HHmm */
function fileTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

/** subject label for filenames */
function subjectLabel(questions) {
  const subjects = [...new Set(questions.map(q => q._subject))];
  return subjects.length === 1 ? subjects[0] : subjects.join('_');
}

/**
 * 모의고사 문제지 PDF 하나를 만든다 (정답표는 만들지 않는다).
 * @param {Array} questions - selected question objects with _subject field
 * @param {Function} onProgress - callback(done, total)
 * @param {{sourceMode?: 'each'|'end'}} options - 출처를 문항마다 적을지(each), 문제지 끝 표로 모을지(end)
 */
export async function generateMockExamPDF(questions, onProgress, options = {}) {
  const sourceMode = options.sourceMode === 'each' ? 'each' : 'end';
  const fontData = await loadFontData();
  _qrData = await loadQr();

  const imageDataList = await processQuestionImages(questions, onProgress);

  const ts = fileTimestamp();
  const label = subjectLabel(questions);
  generateQuestionPDF(imageDataList, questions, `${ts}_${SITE.short}_${label}_문제지.pdf`, fontData, sourceMode);
}

/** 문항 그림을 번호까지 바꿔 문항마다 조각 목록 [{ dataUrl, width, height, wide }] 으로 (긴 그림은 여러 조각) */
export async function processQuestionImages(questions, onProgress) {
  const list = [];
  for (let i = 0; i < questions.length; i++) {
    list.push(await loadAndProcessImage(questions[i], i + 1));
    if (onProgress) onProgress(i + 1, questions.length);
  }
  return list;
}

// ── 그림 속 글자 찾기 ──

const INK = 150;

/** 어두운 점 지도. 그림 높이 대부분을 지나는 세로줄(단 구분선)은 글자가 아니라서 지운다. */
function inkMap(ctx, w, h) {
  const px = ctx.getImageData(0, 0, w, h).data;
  const ink = new Uint8Array(w * h);
  const colCount = new Uint32Array(w);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      if ((px[k] * 0.299 + px[k + 1] * 0.587 + px[k + 2] * 0.114) < INK) {
        ink[y * w + x] = 1;
        colCount[x]++;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    if (colCount[x] > h * 0.6) for (let y = 0; y < h; y++) ink[y * w + x] = 0;
  }
  return ink;
}

function rowInk(ink, w, y) {
  let n = 0;
  for (let x = 0; x < w; x++) n += ink[y * w + x];
  return n;
}

/** y0 아래 첫 글자 줄의 { top, bottom } */
function findLine(ink, w, h, y0) {
  let top = -1;
  for (let y = Math.max(0, y0); y < h; y++) {
    if (rowInk(ink, w, y) > 2) { top = y; break; }
  }
  if (top < 0) return null;
  let bottom = top;
  let blank = 0;
  for (let y = top; y < h && y < top + 200; y++) {
    if (rowInk(ink, w, y) > 0) { bottom = y; blank = 0; } else if (++blank >= 3) break;
  }
  return { top, bottom: bottom + 1 };
}

/** 줄 맨 왼쪽 낱말(번호, [17~18])의 상자. next = 그 뒤 글자가 시작하는 x */
function findToken(ink, w, line) {
  const lineH = line.bottom - line.top;
  const col = x => {
    for (let y = line.top; y < line.bottom; y++) if (ink[y * w + x]) return true;
    return false;
  };
  let x0 = -1;
  for (let x = 0; x < w; x++) if (col(x)) { x0 = x; break; }
  if (x0 < 0) return null;
  const gapMin = Math.max(5, Math.round(lineH * 0.3));
  let x1 = x0;
  let gap = 0;
  for (let x = x0; x < w && x < x0 + lineH * 7; x++) {
    if (col(x)) { x1 = x; gap = 0; } else if (++gap >= gapMin) break;
  }
  // [17~18] 처럼 대괄호로 시작하면 닫는 대괄호까지를 한 낱말로 본다 (글자 사이가 넓은 시험지가 있다)
  const glyphs = glyphRuns(ink, w, line, x0, Math.min(w, x0 + lineH * 7));
  const isBracket = glyphs.length > 1 && glyphs[0].span >= lineH * 0.8 && glyphs[0].width <= lineH * 0.35;
  if (isBracket) {
    const close = glyphs.slice(1).find(g => g.span >= glyphs[0].span * 0.9 && g.width <= lineH * 0.35);
    if (close) x1 = close.x1 - 1;
  }
  let next = x1 + 1;
  while (next < w && !col(next)) next++;
  // 낱말의 실제 위아래 (숫자 높이로 글자 크기를, 아래 끝으로 기준선을 맞춘다)
  let tTop = line.bottom;
  let tBot = line.top;
  for (let y = line.top; y < line.bottom; y++) {
    for (let xx = x0; xx <= x1; xx++) {
      if (ink[y * w + xx]) { if (y < tTop) tTop = y; if (y > tBot) tBot = y; break; }
    }
  }
  return { x0, x1: x1 + 1, top: tTop, bottom: tBot + 1, next, lineH, isBracket };
}

/** 줄 안의 글자 조각(잉크 세로줄이 이어진 구간)마다 너비와 위아래 길이 */
function glyphRuns(ink, w, line, from, to) {
  const runs = [];
  let cur = null;
  for (let x = from; x < to; x++) {
    let lo = -1;
    let hi = -1;
    for (let y = line.top; y < line.bottom; y++) {
      if (ink[y * w + x]) { if (lo < 0) lo = y; hi = y; }
    }
    if (lo >= 0) {
      if (!cur) cur = { x0: x, lo, hi };
      cur.lo = Math.min(cur.lo, lo);
      cur.hi = Math.max(cur.hi, hi);
      cur.x1 = x + 1;
    } else if (cur) {
      runs.push({ ...cur, width: cur.x1 - cur.x0, span: cur.hi - cur.lo + 1 });
      cur = null;
    }
  }
  if (cur) runs.push({ ...cur, width: cur.x1 - cur.x0, span: cur.hi - cur.lo + 1 });
  return runs;
}

/** 낱말을 흰색으로 덮고 새 글자를 같은 크기, 같은 기준선으로 쓴다 */
function replaceToken(ctx, tok, text, kind) {
  const pad = Math.max(2, Math.round(tok.lineH * 0.08));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tok.x0 - pad, tok.top - pad, tok.x1 - tok.x0 + pad * 2, tok.bottom - tok.top + pad * 2);
  const h = tok.bottom - tok.top;
  const family = kind === 'number'
    ? '"Times New Roman", "Batang", serif'
    : '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  // 100px 로 그려 보고 실제 글자 높이가 원래 낱말 높이와 같아지게 크기를 정한다
  ctx.font = `bold 100px ${family}`;
  ctx.textBaseline = 'alphabetic';
  const probe = ctx.measureText(text);
  const probeH = (probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent) || 70;
  const size = Math.max(10, Math.round(100 * h / probeH));
  ctx.font = `bold ${size}px ${family}`;
  const m = ctx.measureText(text);
  ctx.fillStyle = '#000000';
  const room = tok.next - tok.x0 - Math.round(tok.lineH * 0.25);
  const textW = m.width;
  // 새 글자의 위 끝을 원래 낱말의 위 끝에 맞춘다
  const y = tok.top + (m.actualBoundingBoxAscent || size * 0.7);
  ctx.save();
  // 새 번호가 원래보다 길어 뒤 글자에 닿으면 가로로만 살짝 줄인다
  if (textW > room && room > 0) {
    ctx.translate(tok.x0, 0);
    ctx.scale(room / textW, 1);
    ctx.fillText(text, 0, y);
  } else {
    ctx.fillText(text, tok.x0, y);
  }
  ctx.restore();
}

/** 예전 방식(왼쪽 위 고정 크기 덮기). 번호를 못 찾았을 때만 */
function fallbackNumber(ctx, w, number) {
  const scale = COL_W / w;
  const coverW = Math.round(5.5 / scale);
  const coverH = Math.round(4.5 / scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, coverW, coverH);
  ctx.fillStyle = '#000000';
  ctx.font = `bold ${Math.round(coverH * 0.75)}px "Times New Roman", serif`;
  ctx.textBaseline = 'top';
  ctx.fillText(`${number}.`, 2, 2);
}

function plausible(tok, maxWidthEm) {
  return tok && tok.lineH > 8 && tok.lineH < 160 && (tok.x1 - tok.x0) < tok.lineH * maxWidthEm;
}

/** 그림을 불러와 번호를 바꾸고 { dataUrl, width, height } 로 */
function loadAndProcessImage(question, newNumber) {
  return new Promise((resolve) => {
    const subject = question._subject;
    const fileName = imageFileNameOf(question);
    const basePath = `${import.meta.env.BASE_URL}images/${encodeURIComponent(SUBJECT_DIR[subject] || subject)}`;

    const img = new Image();
    img.crossOrigin = 'anonymous';

    const processImage = (loadedImg) => {
      const W = loadedImg.naturalWidth;
      const H = loadedImg.naturalHeight;
      const src = document.createElement('canvas');
      src.width = W;
      src.height = H;
      const sctx = src.getContext('2d', { willReadFrequently: true });
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, W, H);
      sctx.drawImage(loadedImg, 0, 0);
      const ink = inkMap(sctx, W, H);

      // 1. 맨 위 번호를 새 번호로 (원본 좌표에서)
      const line = findLine(ink, W, H, 0);
      const tok = line && findToken(ink, W, line);
      if (plausible(tok, 3.5)) {
        replaceToken(sctx, tok, `${newNumber}.`, 'number');
      } else {
        fallbackNumber(sctx, W, newNumber);
      }

      // 2. 내보내기. 넣을 자리보다 많이 긴 그림은 글자 없는 줄에서 잘라 여러 조각으로
      const rule = pieceRule({ w: W, h: H }, COL, COL_GAP);
      if (!rule.maxPiecePx) {
        resolve([{ dataUrl: src.toDataURL('image/jpeg', 0.85), width: W, height: H, wide: rule.wide }]);
        return;
      }
      // 글자 없는 줄: 상자 테두리 같은 세로줄 몇 점은 글자로 치지 않는다
      const cuts = findCuts(H, rule.maxPiecePx, yy => rowInk(ink, W, yy) <= 8);
      const pieces = [];
      for (let k = 0; k < cuts.length - 1; k++) {
        const top = cuts[k];
        const ph = cuts[k + 1] - top;
        const c = document.createElement('canvas');
        c.width = W;
        c.height = ph;
        c.getContext('2d').drawImage(src, 0, top, W, ph, 0, 0, W, ph);
        pieces.push({ dataUrl: c.toDataURL('image/jpeg', 0.85), width: W, height: ph, wide: rule.wide });
      }
      resolve(pieces);
    };

    // Try .webp first, then .png, then create placeholder
    img.onload = () => processImage(img);
    img.onerror = () => {
      const img2 = new Image();
      img2.crossOrigin = 'anonymous';
      img2.onload = () => processImage(img2);
      img2.onerror = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 300;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#f5f5f5';
        ctx.fillRect(0, 0, 400, 300);
        ctx.fillStyle = '#86868b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${newNumber}. 그림 없음`, 200, 140);
        ctx.fillText(`(${displayName(subject)} ${question.학년도} ${question.분류} ${question.번호}번)`, 200, 165);
        resolve([{ dataUrl: canvas.toDataURL('image/jpeg', 0.85), width: 400, height: 300, wide: false }]);
      };
      img2.src = `${basePath}/${encodeURIComponent(fileName)}.png`;
    };
    img.src = `${basePath}/${encodeURIComponent(fileName)}.webp`;
  });
}

// 문항마다 출처를 적을 때 그림 아래에 남기는 높이(mm)
const SOURCE_LINE_H = 4.5;

/**
 * 문제지 PDF. 배치는 mockLayout.js 의 planLayout 이 정한다.
 * imageDataList: 문항마다 조각 목록 (processQuestionImages)
 */
function generateQuestionPDF(imageDataList, questions, fileName, fontData, sourceMode = 'end') {
  const extraH = sourceMode === 'each' ? SOURCE_LINE_H : 0;
  const doc = new jsPDF('p', 'mm', 'a4');
  registerFont(doc, fontData);

  // 조각을 한 줄로 펴고, 출처 줄은 문항의 마지막 조각 아래에만 둔다
  const flat = [];
  imageDataList.forEach((parts, qi) => {
    parts.forEach((part, k) => {
      flat.push({
        part, qi,
        last: k === parts.length - 1,
        piece: { w: part.width, h: part.height, wide: part.wide, cont: k > 0, extra: k === parts.length - 1 ? extraH : 0 }
      });
    });
  });
  const plan = planLayout(flat.map(f => f.piece), COL, ITEM_GAP, COL_GAP);

  let pageNum = 1;
  drawPageHeader(doc, pageNum);
  const widePages = new Set();

  plan.forEach((spot, i) => {
    while (spot.page + 1 > pageNum) {
      doc.addPage();
      pageNum++;
      drawPageHeader(doc, pageNum);
    }
    const { part, qi, last } = flat[i];
    let x;
    if (spot.col === 'wide') {
      widePages.add(spot.page + 1);
      x = MARGIN + spot.x;
    } else {
      x = MARGIN + spot.col * (COL_W + COL_GAP) + spot.x;
    }
    const y = MARGIN + HEADER_H + spot.y;
    doc.addImage(part.dataUrl, 'JPEG', x, y, spot.w, spot.h);

    // 번호는 그림 안에서 바꿨다 (loadAndProcessImage)

    if (sourceMode === 'each' && last) {
      // 그림 바로 아래 오른쪽에 작은 회색 글씨로 출처
      const q = questions[qi];
      doc.setFont('NanumGothic', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(120, 120, 125);
      doc.text(`${q.학년도}학년도 ${q.분류} ${q.번호}번`, x + spot.w, y + spot.h + 3.2, { align: 'right' });
    }
  });

  // 단 사이 세로줄 (쪽 너비 문항만 있는 쪽에는 긋지 않는다)
  const totalPages = doc.getNumberOfPages();
  for (let pg = 1; pg <= totalPages; pg++) {
    if (widePages.has(pg)) continue;
    doc.setPage(pg);
    const dividerX = MARGIN + COL_W + COL_GAP / 2;
    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.3);
    doc.line(dividerX, MARGIN + HEADER_H, dividerX, PAGE_H - MARGIN);
  }

  if (sourceMode === 'end') drawSourcePage(doc, questions);

  doc.save(fileName);
}

/**
 * Draw page header
 */
function drawPageHeader(doc, pageNum) {
  // 왼쪽 위: 사이트 주소, 오른쪽 위: 사이트 QR
  const qrSize = 9;
  if (_qrData) {
    doc.addImage(_qrData, 'PNG', PAGE_W - MARGIN - qrSize, MARGIN - 0.5, qrSize, qrSize);
  }
  doc.setFont('NanumGothic', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 31);
  // 글자 기준선을 QR 아래 끝에 맞춘다
  doc.text(SITE_URL_TEXT, MARGIN, _qrData ? MARGIN - 0.5 + qrSize : MARGIN + 6);

  doc.setFont('NanumGothic', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 115);
  doc.text(`- ${pageNum} -`, PAGE_W / 2, PAGE_H - MARGIN + 5, { align: 'center' });

  // 왼쪽 아래: 출처 (평가원 기출 게시판 링크)
  doc.setFontSize(8);
  doc.textWithLink(KICE_SOURCE_TEXT, MARGIN, PAGE_H - MARGIN + 5, { url: KICE_SOURCE_URL });

  // Header line
  doc.setDrawColor(229, 229, 229);
  doc.setLineWidth(0.3);
  doc.line(MARGIN, MARGIN + HEADER_H - 2, PAGE_W - MARGIN, MARGIN + HEADER_H - 2);
}

/**
 * 문제지 맨 끝 쪽의 출처표 (2026-11-30 정답표 PDF 대신).
 * 서술형은 정답이 하나로 정해지지 않아 정답 칸을 두지 않고 번호, 출처, 배점만 적는다.
 */
function drawSourcePage(doc, questions) {
  doc.addPage();
  doc.setFont('NanumGothic', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 31);
  doc.text('출처', PAGE_W / 2, MARGIN + 10, { align: 'center' });

  const widths = [25, 105, 25];          // 번호, 출처, 배점
  const tableW = widths.reduce((a, b) => a + b, 0);
  const left = (PAGE_W - tableW) / 2;
  const rowH = 7;
  const tableTop = MARGIN + 20;
  let y = tableTop;

  const drawRow = (cells, bold, shade) => {
    if (shade) {
      doc.setFillColor(248, 248, 248);
      doc.rect(left, y, tableW, rowH, 'F');
    }
    doc.setFont('NanumGothic', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 9 : 8.5);
    doc.setTextColor(bold ? 30 : 66, bold ? 30 : 66, bold ? 31 : 69);
    let x = left;
    cells.forEach((cell, ci) => {
      doc.text(cell, x + widths[ci] / 2, y + rowH / 2 + 1, { align: 'center' });
      x += widths[ci];
    });
    doc.setDrawColor(229, 229, 229);
    doc.setLineWidth(0.3);
    doc.line(left, y + rowH, left + tableW, y + rowH);
    y += rowH;
  };

  drawRow(['번호', '출처', '배점'], true, true);
  questions.forEach((q, i) => {
    if (y + rowH > PAGE_H - MARGIN) {
      doc.addPage();
      y = MARGIN + 10;
      drawRow(['번호', '출처', '배점'], true, true);
    }
    drawRow([`${i + 1}`, `${q.학년도}학년도 ${q.분류} ${q.번호}번`, String(q.배점 ?? '')], false, false);
  });

  // 표 아래: 출처 (평가원 기출 게시판 링크)
  if (y + 10 > PAGE_H - MARGIN) { doc.addPage(); y = MARGIN; }
  doc.setFont('NanumGothic', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 115);
  doc.textWithLink(KICE_SOURCE_TEXT, left, y + 8, { url: KICE_SOURCE_URL });
}
