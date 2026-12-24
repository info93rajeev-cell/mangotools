import type { BuildModel } from '@mangotools/runtime';
import type { SiteLanguage } from '../site/siteStrings.ts';
import css from './modelProgress.module.css';
import { workText } from './roomWorkStrings.ts';
import { hasPipeRoutes, PIPE_CORNERS, type PipeCorner, pipeCornerOf } from './serviceRoutes.ts';

/** The person says where the pipes really come down, and the picture follows. */
export function PipeCornerChoice(props: {
  model: BuildModel;
  lang: SiteLanguage;
  busy: boolean;
  onUpdateModel: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
}) {
  const { model, lang } = props;
  if (!hasPipeRoutes(model)) return null;
  const current = pipeCornerOf(model);
  return (
    <div class={css.row} data-pipe-corner={current}>
      <label class={css.soft} for="pipe-corner">
        {workText('pipeCorner', lang)}
      </label>
      <select
        id="pipe-corner"
        class={css.roomSelect}
        disabled={props.busy}
        value={String(current)}
        onChange={(event) => {
          const pipeCorner = Number(event.currentTarget.value) as PipeCorner;
          void props.onUpdateModel((m) => ({ ...m, pipeCorner }));
        }}
      >
        {PIPE_CORNERS.map((corner) => (
          <option key={corner} value={String(corner)}>
            {workText(`corner${corner}`, lang)}
          </option>
        ))}
      </select>
      <span class={css.soft}>{workText('hint', lang)}</span>
    </div>
  );
}
