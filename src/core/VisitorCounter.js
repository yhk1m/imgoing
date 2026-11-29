// © 2026 김용현
// 방문자 수. 못 받아도 화면에 영향이 없다.
import { apiGet } from './api.js';

export async function trackVisit() {
  // 화면 확인용으로 열 때는 세지 않고 보기만 한다 (?noview=1)
  const peek = new URLSearchParams(location.search).has('noview');
  try {
    const data = await apiGet(peek ? { action: 'visit', peek: '1' } : { action: 'visit' });
    const today = document.getElementById('vcToday');
    const total = document.getElementById('vcTotal');
    if (today && data.today != null) today.textContent = Number(data.today).toLocaleString();
    if (total && data.total != null) total.textContent = Number(data.total).toLocaleString();
  } catch {
    // 조용히 넘어간다
  }
}
