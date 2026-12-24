import type { BuildModel, BuildRoom, BuildTrade } from '@mangotools/runtime';
import { CardIcon } from '../CardIcon.tsx';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { TRADE_ORDER } from './modelActions.ts';
import css from './modelProgress.module.css';
import {
  MODEL_TRADE_LABELS,
  type ModelZone,
  modelText,
  modelZones,
  modelStrings as ms,
  zoneLabel,
} from './modelStrings.ts';
import { roomName } from './roomNames.ts';
import { workSlipStrings as ws } from './workSlipStrings.ts';

export function ModelEmptyState({
  lang,
  onOpenDrawings,
}: {
  lang: SiteLanguage;
  onOpenDrawings: () => void;
}) {
  return (
    <section class={css.emptyCard}>
      <h2 class={css.heading}>{modelText(ms.noModelTitle, lang)}</h2>
      <p class={css.soft}>{modelText(ms.noModelBody, lang)}</p>
      <button type="button" class={`${css.pillBtn} ${css.goBtn}`} onClick={onOpenDrawings}>
        {modelText(ms.openDrawingsBtn, lang)}
      </button>
    </section>
  );
}

export function ModelFilterBar(props: {
  zone: ModelZone;
  roomId: string;
  trade: '' | BuildTrade;
  rooms: BuildRoom[];
  parts: BuildModel['parts'];
  lang: SiteLanguage;
  onZone: (z: ModelZone) => void;
  onRoom: (id: string) => void;
  onTrade: (t: '' | BuildTrade) => void;
}) {
  const { zone, roomId, trade, rooms, parts, lang, onZone, onRoom, onTrade } = props;
  const zones = modelZones(parts);
  return (
    <div class={css.filterBar}>
      <div class={css.row}>
        {zones.map((z) => (
          <button
            key={z}
            type="button"
            class={css.pillBtn}
            aria-pressed={zone === z}
            onClick={() => {
              onZone(z);
              if (z !== 'all' && rooms.some((r) => r.id === roomId && String(r.level) !== z))
                onRoom('');
            }}
          >
            {zoneLabel(z, parts, lang)}
          </button>
        ))}
      </div>
      <div class={css.row}>
        <select
          class={css.roomSelect}
          aria-label={modelText(ms.roomSelectLabel, lang)}
          value={roomId}
          onChange={(e) => {
            const id = e.currentTarget.value;
            const r = rooms.find((x) => x.id === id);
            if (r && zone !== 'all') onZone(String(r.level));
            onRoom(id);
          }}
        >
          <option value="">{modelText(ms.allRooms, lang)}</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {roomName(r, lang)}
              {rooms.some((other) => other.id !== r.id && other.name === r.name) &&
                ` · ${zoneLabel(String(r.level), parts, lang)}`}
            </option>
          ))}
        </select>
        <button
          type="button"
          class={css.pillBtn}
          aria-pressed={trade === ''}
          onClick={() => onTrade('')}
        >
          {modelText(ms.allTrades, lang)}
        </button>
        {TRADE_ORDER.map((t) => (
          <button
            key={t}
            type="button"
            class={css.pillBtn}
            aria-pressed={trade === t}
            onClick={() => onTrade(t)}
          >
            {modelText(MODEL_TRADE_LABELS[t], lang)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ModelHeaderBar(props: {
  lang: SiteLanguage;
  showList: boolean;
  webglFailed: boolean;
  onListMode: (v: boolean) => void;
  onOpenSlip: () => void;
}) {
  const { lang, showList, webglFailed, onListMode, onOpenSlip } = props;
  return (
    <div class={css.headerRow}>
      <h2 class={css.heading}>
        <CardIcon name="box" />
        {modelText(ms.heading, lang)}
      </h2>
      <div class={css.row}>
        <button
          type="button"
          class={css.pillBtn}
          aria-pressed={!showList}
          disabled={webglFailed}
          onClick={() => onListMode(false)}
        >
          {modelText(ms.view3d, lang)}
        </button>
        <button
          type="button"
          class={css.pillBtn}
          aria-pressed={showList}
          onClick={() => onListMode(true)}
        >
          {modelText(ms.viewList, lang)}
        </button>
        <button type="button" class={`${css.pillBtn} ${css.slipBtn}`} onClick={onOpenSlip}>
          {modelText(ws.openBtn, lang)}
        </button>
      </div>
    </div>
  );
}
