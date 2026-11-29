#!/usr/bin/env node
// © 2026 김용현
/**
 * 관리자 모드에서 내보낸 JSON을 public/data/{과목}.json 에 합친다.
 * 사용법: node scripts/merge-edits.js <내보낸 파일.json>
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { applyEdits } from './lib/applyEdits.js';

const DATA_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');

const file = process.argv[2];
if (!file || !existsSync(resolve(file))) {
  console.error('사용법: node scripts/merge-edits.js <내보낸 파일.json>');
  process.exit(1);
}

const exported = JSON.parse(readFileSync(resolve(file), 'utf-8'));
let total = 0;
for (const [subject, edits] of Object.entries(exported.edits || {})) {
  const path = resolve(DATA_DIR, `${subject}.json`);
  if (!existsSync(path)) {
    console.warn(`건너뜀: ${subject}.json 이 없어요`);
    continue;
  }
  const rows = JSON.parse(readFileSync(path, 'utf-8'));
  const n = applyEdits(rows, edits);
  writeFileSync(path, JSON.stringify(rows, null, 1) + '\n', 'utf-8');
  console.log(`${subject}: ${n}칸 반영`);
  total += n;
}
console.log(`모두 ${total}칸을 반영했어요. 브라우저에 남은 수정은 이제 데이터와 같은 값이라 그대로 두어도 돼요.`);
