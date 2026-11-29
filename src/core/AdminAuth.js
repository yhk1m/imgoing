// © 2026 김용현
// 관리자 확인. 비밀번호는 코드에 없다. Apps Script 가 맞는지 알려 주고,
// 맞으면 이 탭이 열려 있는 동안만 기억한다(시트에 쓰는 요청마다 함께 보내야 해서).
import { apiPost } from './api.js';

const KEY = 'imgoing_admin_pw';

export function savedPassword() {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

export function isAdminSession() {
  return savedPassword() !== '';
}

/** 맞으면 true. 통신이 안 되면 오류를 던진다. */
export async function verifyAdmin(password) {
  const res = await apiPost({ action: 'verify', password });
  if (res.ok) sessionStorage.setItem(KEY, password);
  return Boolean(res.ok);
}

export function signOutAdmin() {
  sessionStorage.removeItem(KEY);
}
