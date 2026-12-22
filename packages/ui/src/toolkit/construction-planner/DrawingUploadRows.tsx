import { barText } from './barStrings.ts';
import { constructionPlannerStrings as t } from './constructionPlannerStrings.ts';
import type { DrawingUploadRow } from './drawingUploadRows.ts';
import type { DrawingCategory, SheetMetadata } from './types.ts';

interface Props {
  rows: DrawingUploadRow[];
  change: (index: number, patch: Partial<SheetMetadata>) => void;
}
export function DrawingUploadRows({ rows, change }: Props) {
  return (
    <>
      {rows.map((row, index) => (
        <fieldset key={row.sheet.id}>
          {row.file && <legend>{row.file.name}</legend>}
          <DrawingRowFields
            row={row}
            index={index}
            total={rows.length}
            change={(patch) => change(index, patch)}
          />
        </fieldset>
      ))}
    </>
  );
}
function DrawingRowFields({
  row,
  index,
  total,
  change,
}: {
  row: DrawingUploadRow;
  index: number;
  total: number;
  change: (patch: Partial<SheetMetadata>) => void;
}) {
  const label = (text: string) => (total > 1 ? `${text} ${index + 1}` : text);
  return (
    <>
      <label>
        {label(t.drawingCategory)}
        <select
          aria-label={label(t.drawingCategory)}
          value={row.sheet.category}
          onChange={(event) => change({ category: event.currentTarget.value as DrawingCategory })}
        >
          <option value="unsorted">{t.unsortedLabel}</option>
          <option value="architectural">{t.archPlanLabel}</option>
          <option value="structural">{t.structPlanLabel}</option>
          <option value="section-elevation">{t.secElevLabel}</option>
          <option value="member-details">{t.memberDetailsLabel}</option>
        </select>
      </label>
      <label>
        {label(t.sheetNumber)}
        <input
          required
          aria-label={label(t.sheetNumber)}
          value={row.sheet.sheetNumber}
          onInput={(event) => change({ sheetNumber: event.currentTarget.value })}
        />
      </label>
      <label>
        {barText('revision')}
        <input
          maxLength={40}
          aria-label={label(barText('revision'))}
          value={row.sheet.revision}
          onInput={(event) => change({ revision: event.currentTarget.value })}
        />
      </label>
      <label>
        {label(t.sheetTitle)}
        <input
          required
          aria-label={label(t.sheetTitle)}
          value={row.sheet.name}
          onInput={(event) => change({ name: event.currentTarget.value })}
        />
      </label>
    </>
  );
}
