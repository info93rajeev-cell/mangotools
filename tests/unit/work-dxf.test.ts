import { expect, it } from 'vitest';
import { checkedDrawing } from '../../packages/ui/src/toolkit/construction-planner/drawingFiles.ts';
import { shortRoomName } from '../../packages/ui/src/toolkit/construction-planner/model/modelActions.ts';

it('retains slash-separated architectural labels in both languages', () => {
  const rooms = [{ name: 'PORCH / PARKING', id: 'porch', level: 0 }];
  expect(shortRoomName(rooms, 'porch', 'hi')).toBe('PORCH / PARKING');
  expect(shortRoomName(rooms, 'porch', 'en')).toBe('PORCH / PARKING');
  expect(shortRoomName([{ name: 'Kitchen / रसोई', id: 'r0', level: 0 }], 'r0', 'hi')).toBe('रसोई');
});
it('accepts ASCII DXF by content and rejects binary files and disguised HTML', async () => {
  const file = (text: string) => checkedDrawing(new File([text], 'house.dxf'));
  await expect(file('0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF')).resolves.toMatchObject({
    type: 'application/dxf',
  });
  for (const bad of ['AC1032', 'AutoCAD Binary DXF\0', '<svg>'])
    await expect(file(bad)).rejects.toThrow();
});
