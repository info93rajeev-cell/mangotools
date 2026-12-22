import { expect, it } from 'vitest';
import { plan } from './operation.ts';
import { input } from './schema.ts';

const settings = {
  level: 0,
  layers: [{ layer: 'A', role: 'walls' }],
  area: { min: { x: '0', y: '0' }, max: { x: '4000', y: '4000' } },
  known: { confirmed: true, drawingLength: '4', actualMm: '4' },
  heights: {
    baseMm: '0',
    wallMm: '3048',
    doorMm: '2134',
    windowSize: { sillMm: '914', headMm: '2134' },
    confirmed: true,
  },
};
const walls = [
  '0 LINE 8 A 10 0 20 0 11 4000 21 0',
  '0 LINE 8 A 10 4000 20 0 11 4000 21 4000',
  '0 LINE 8 A 10 4000 20 4000 11 0 21 4000',
  '0 LINE 8 A 10 0 20 4000 11 0 21 0',
  '0 LINE 8 A 10 200 20 200 11 3800 21 200',
  '0 LINE 8 A 10 3800 20 200 11 3800 21 3800',
  '0 LINE 8 A 10 3800 20 3800 11 200 21 3800',
  '0 LINE 8 A 10 200 20 3800 11 200 21 200',
];
function read(lines: string[], options = {}) {
  const text = [
    '0 SECTION 2 ENTITIES',
    ...lines,
    '0 TEXT 8 TEXT 10 1000 20 1000 1 OFFICE',
    '0 ENDSEC 0 EOF',
  ]
    .join(' ')
    .split(' ')
    .join('\n');
  const r = plan(input.parse({ text, ...settings, ...options }));
  if (typeof r === 'string') throw Error(r);
  return r;
}
it('keeps scale and heights explicit, maps a custom layer, separates floors and crops a section', () => {
  expect(read(walls, { known: undefined }).parts).toEqual([]);
  expect(read(walls, { heights: undefined }).rooms).toEqual([]);
  expect(read(walls, { layers: [{ layer: 'A', role: 'ignore' }] }).parts).toEqual([]);
  const r = read([...walls, '0 LINE 8 A 10 5000 20 0 11 5000 21 7000']);
  expect(r.unread).toEqual([]);
  expect(r.rooms[0]).toMatchObject({
    name: 'OFFICE',
    box: { dx: 3600, dy: 3600 },
    door: false,
    outside: false,
  });
  expect(r.parts).toHaveLength(4);
  expect(r.parts.every((p) => !p.confirmed)).toBe(true);
  expect(read(walls, { level: 1 }).rooms[0].id).not.toBe(r.rooms[0].id);
});
it('leaves an open region open and reports its label and the unpaired face', () => {
  const r = read(walls.slice(1));
  expect(r.rooms).toEqual([]);
  expect(r.unread).toContainEqual({
    at: { x: '1000', y: '1000' },
    layer: '',
    reason: 'open-region',
  });
  expect(r.unread.some((i) => i.reason === 'unpaired')).toBe(true);
});
it('uses both faces of an opening and splits masonry below and above it', () => {
  const r = read([
    ...walls,
    '0 LINE 8 WINDOWS 10 400 20 0 11 1500 21 0',
    '0 LINE 8 WINDOWS 10 400 20 200 11 1500 21 200',
    '0 ARC 8 DOORS 10 4000 20 500 40 900 50 90 51 180',
  ]);
  expect(r.rooms[0]).toMatchObject({ outside: true, door: true });
  expect(r.parts.find((p) => p.kind === 'window')?.boxes[0]).toEqual({
    x: 400,
    y: 0,
    z: 914,
    dx: 1100,
    dy: 200,
    dz: 1220,
  });
  expect(r.parts.find((p) => p.mark === 'Wall 1')?.boxes).toHaveLength(4);
  expect(r.parts.find((p) => p.kind === 'door')?.exterior).toBe(true);
});
it('pairs 228 and 229 mm returns around a rounded corner without inventing a fifth wall', () => {
  const lines = walls.map((l) => l.replaceAll(' 200', ' 229').replaceAll(' 3800', ' 3772'));
  expect(read(lines).parts).toHaveLength(4);
});
