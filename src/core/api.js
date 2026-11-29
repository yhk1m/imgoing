// © 2026 김용현
// Apps Script 와 말하는 곳은 여기 하나다. API_URL 이 비어 있으면 모든 호출이 실패로 끝난다(화면은 그대로 돈다).
import { API_URL } from '../config.js';

const TIMEOUT_MS = 10000;

async function request(url, options) {
  if (!API_URL) throw new Error('API_URL 이 비어 있어요');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function apiGet(params) {
  return request(`${API_URL}?${new URLSearchParams(params)}`);
}

/** Apps Script 는 사전 요청(preflight)을 받지 못하므로 text/plain 으로 보낸다. */
export function apiPost(body) {
  return request(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body)
  });
}
