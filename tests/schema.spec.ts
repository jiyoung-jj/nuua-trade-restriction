import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// 표 데이터(content.json)가 schema/content.schema.json 규칙을 지키는지 검사
const root = join(__dirname, '..');
const docDir = join(root, 'docs/trade-restriction');
const data = JSON.parse(readFileSync(join(docDir, 'content.json'), 'utf8'));
const schema = JSON.parse(readFileSync(join(root, 'schema/content.schema.json'), 'utf8'));
const html = readFileSync(join(docDir, 'index.html'), 'utf8');

const TYPES: string[] = schema.$defs.columnType.enum;
const BADGES: string[] = schema.$defs.badge.properties.s.enum;
const tables = Object.entries<any>(data.tables);

test.describe('content.json 스키마', () => {
  test('열 종류는 스키마에 정의된 값만 사용', () => {
    for (const [id, t] of tables) {
      for (const c of t.columns) expect(TYPES, `${id}: ${c}`).toContain(c);
      expect(['label', 'id'], `${id}: 첫 열`).toContain(t.columns[0]);
    }
  });

  test('head와 모든 행의 칸 수가 열 수와 같음', () => {
    for (const [id, t] of tables) {
      expect(t.head.length, `${id} head`).toBe(t.columns.length);
      t.rows.forEach((r: unknown[], i: number) =>
        expect(r.length, `${id} ${i + 1}행`).toBe(t.columns.length),
      );
    }
  });

  test('status 열은 배지 배열 또는 "-", 나머지 열은 문자열', () => {
    for (const [id, t] of tables) {
      t.rows.forEach((r: any[], i: number) =>
        r.forEach((v, j) => {
          const where = `${id} ${i + 1}행 ${j + 1}열`;
          if (t.columns[j] === 'status') {
            if (v === '-') return;
            expect(Array.isArray(v), where).toBe(true);
            for (const b of v) {
              expect(BADGES, where).toContain(b.s);
              expect(typeof b.t, where).toBe('string');
            }
          } else {
            expect(typeof v, where).toBe('string');
            expect((v as string).trim().length, where).toBeGreaterThan(0);
          }
        }),
      );
    }
  });

  test('[M]·Q 참조가 안내 문구·확인 사항 표에 존재', () => {
    const ids = (t?: { rows: string[][] }) => new Set((t?.rows ?? []).map((r) => r[0]));
    const msgIds = ids(data.tables.messages);
    const qIds = ids(data.tables.open);
    const all = JSON.stringify(data.tables) + html;
    for (const m of all.matchAll(/\[(M\d+)\]/g)) expect(msgIds, m[1]).toContain(m[1]);
    for (const m of JSON.stringify(data.tables).matchAll(/"t":"(Q\d+)"/g)) expect(qIds, m[1]).toContain(m[1]);
  });

  test('HTML 자리표시와 표 데이터가 1:1로 대응', () => {
    const slots = [...html.matchAll(/data-table="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(slots).size, '중복 자리표시').toBe(slots.length);
    expect(slots.sort()).toEqual(Object.keys(data.tables).sort());
  });
});
