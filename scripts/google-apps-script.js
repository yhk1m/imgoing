// © 2026 김용현
/**
 * IMGOing (임고잉) Apps Script (예시답안, 방문자 수, 관리자 확인)
 *
 * 준비
 * 1. 구글 시트를 새로 만들고 탭 두 개를 만든다.
 *    - 「예시답안」: 첫 줄에 키, 이름, 내용, 날짜, 승인
 *    - 「방문자」: 첫 줄에 날짜, 수
 *    「예시답안」 탭의 E열(승인)은 2번째 줄부터 체크박스로 만든다(삽입 > 체크박스).
 * 2. 확장 프로그램 > Apps Script 에 이 파일 내용을 붙여 넣는다.
 * 3. 프로젝트 설정 > 스크립트 속성에 ADMIN_PASSWORD 를 더하고 관리자 비밀번호를 넣는다.
 * 4. 배포 > 새 배포 > 웹 앱. 실행: 나, 액세스: 모든 사용자. 나온 주소를 src/config.js 의 API_URL 에 넣는다.
 * 코드를 고치면 배포 관리 > 수정 > 새 버전으로 다시 배포해야 반영된다.
 */

const SHEET_ANSWERS = '예시답안';
const SHEET_VISITS = '방문자';
const MAX_NAME = 20;
const MAX_CONTENT = 2000;

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function isAdmin(password) {
  const saved = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  return Boolean(saved) && String(password || '') === saved;
}

function today() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
}

function doGet(e) {
  const action = (e.parameter.action || '').toString();
  if (action === 'visit') return json(countVisit(e.parameter.peek === '1'));
  if (action === 'answers') return json({ ok: true, answers: approvedAnswers() });
  return json({ ok: false, error: 'unknown action' });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'bad request' });
  }
  if (body.action === 'verify') return json({ ok: isAdmin(body.password) });
  if (body.action === 'submitAnswer') return json(addAnswer(body, false));
  if (body.action === 'adminAnswer') {
    if (!isAdmin(body.password)) return json({ ok: false, error: 'forbidden' });
    return json(addAnswer(body, true));
  }
  return json({ ok: false, error: 'unknown action' });
}

function approvedAnswers() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_ANSWERS);
  const rows = sheet.getDataRange().getValues().slice(1);
  return rows
    .filter(r => r[4] === true && r[0] && r[2])
    .map(r => ({
      key: String(r[0]),
      name: String(r[1] || '익명'),
      content: String(r[2]),
      date: r[3] instanceof Date ? Utilities.formatDate(r[3], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[3])
    }));
}

function addAnswer(body, approved) {
  const key = String(body.key || '').trim();
  const name = String(body.name || '').trim().slice(0, MAX_NAME) || '익명';
  const content = String(body.content || '').trim();
  if (!/^([가-힣()]{1,12}_)?\d{4}_(1차|2차|전공A|전공B|전공A 상반기|전공B 상반기|2차 추가|교직논술|교육과정A|교육과정B|교직논술 추가|교육과정A 추가|교육과정B 추가|2차 교직논술|2차 교육과정A|2차 교육과정B|논술|논술 상반기)_\d{1,2}$/.test(key)) return { ok: false, error: 'bad key' };
  if (!content || content.length > MAX_CONTENT) return { ok: false, error: 'bad content' };

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_ANSWERS);
    // 수식으로 읽히지 않게 앞에 작은따옴표를 붙여 글자로 넣는다
    sheet.appendRow([key, "'" + name, "'" + content, today(), approved]);
    sheet.getRange(sheet.getLastRow(), 5).insertCheckboxes();
    if (approved) sheet.getRange(sheet.getLastRow(), 5).setValue(true);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function countVisit(peekOnly) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_VISITS);
    const values = sheet.getDataRange().getValues().slice(1);
    const day = today();
    let rowIndex = -1;
    let total = 0;
    values.forEach((r, i) => {
      const d = r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0]);
      total += Number(r[1]) || 0;
      if (d === day) rowIndex = i + 2;
    });
    let todayCount = rowIndex > 0 ? Number(sheet.getRange(rowIndex, 2).getValue()) || 0 : 0;
    if (!peekOnly) {
      todayCount += 1;
      total += 1;
      if (rowIndex > 0) sheet.getRange(rowIndex, 2).setValue(todayCount);
      else sheet.appendRow(["'" + day, 1]);
    }
    return { ok: true, today: todayCount, total: total };
  } finally {
    lock.releaseLock();
  }
}
