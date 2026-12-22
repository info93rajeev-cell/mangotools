import { expect, it } from 'vitest';
import { readDxf } from './reader.ts';

const file = (body: string, blocks = '', units = '2') =>
  [
    '0 SECTION 2 HEADER 9 $INSUNITS 70',
    units,
    '0 ENDSEC',
    blocks,
    '0 SECTION 2 ENTITIES',
    body,
    '0 ENDSEC 0 EOF',
  ]
    .join(' ')
    .trim()
    .split(/ +/)
    .join('\n');
function read(s: string) {
  const r = readDxf(s);
  if (typeof r === 'string') throw Error(r);
  return r;
}
it('compares the written length and always requires scale confirmation', () => {
  const dim = '0 DIMENSION 13 0 23 0 14 35 24 0 1 35\'-0"';
  expect(read(file(dim)).dimension).toMatchObject({ agrees: true, writtenMm: '10668' });
  expect(read(file(dim, '', '4')).dimension?.agrees).toBe(false);
  expect(read(file(dim, '', '0'))).toMatchObject({ mmPerUnit: null, requiresConfirmation: true });
});
it('expands nested scaled and rotated blocks including nonzero base and layer inheritance', () => {
  const blocks =
    '0 SECTION 2 BLOCKS 0 BLOCK 2 A 10 1 20 2 0 LINE 8 0 10 1 20 2 11 2 21 2 0 ENDBLK 0 BLOCK 2 B 0 INSERT 2 A 10 0 20 0 41 2 0 ENDBLK 0 ENDSEC';
  const d = read(file('0 INSERT 2 B 8 WALL 10 3 20 4 50 90', blocks));
  expect(d.entities[2]).toMatchObject({
    layer: 'WALL',
    points: [
      { x: '3', y: '4' },
      { x: '3', y: '6' },
    ],
  });
});
it('reads two polyline encodings, circles, arcs and chunked text, retaining unread locations', () => {
  const d = read(
    file(
      '0 POLYLINE 70 1 0 VERTEX 10 0 20 0 0 VERTEX 10 1 20 2 0 SEQEND 0 LWPOLYLINE 10 1 20 1 10 3 20 3 0 ARC 10 5 20 5 40 2 50 90 51 180 0 CIRCLE 10 0 20 0 40 1 0 MTEXT 10 2 20 2 3 TEST 1 <b> 0 TEXT 10 1 20 1 1 X 0 SPLINE 10 3 20 5',
    ),
  );
  expect(d.entities.map((e) => e.kind)).toEqual([
    'POLYLINE',
    'LWPOLYLINE',
    'ARC',
    'CIRCLE',
    'MTEXT',
    'TEXT',
  ]);
  expect(d.entities[0].closed).toBe(true);
  expect(d.entities[4].text).toBe('TEST<b>');
  expect(d.unread[0].at).toEqual({ x: '3', y: '5' });
});
it('bounds cycles, bytes, malformed numeric input and rejects binary or DWG with recovery codes', () => {
  const ref = '0 INSERT 2 A 10 0 20 0';
  expect(readDxf(file(ref, `0 SECTION 2 BLOCKS 0 BLOCK 2 A ${ref} 0 ENDBLK 0 ENDSEC`))).toBe(
    'CIVIL_DXF_LIMIT',
  );
  expect(readDxf('x'.repeat(8388609))).toBe('CIVIL_DXF_LIMIT');
  expect(readDxf('AutoCAD Binary DXF\r\n')).toBe('CIVIL_BINARY_SAVE_AS_ASCII_DXF');
  expect(readDxf('AC1032\0')).toBe('CIVIL_DWG_SAVE_AS_ASCII_DXF');
  expect(readDxf('0\nSECTION')).toBe('CIVIL_DXF_INVALID');
  expect(read(file('0 LINE 10 2e99 20 X')).unread).toHaveLength(1);
});
