import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildModel,
  type BuildRoom,
  type BuildTrade,
  type ConstructionProject,
  type SiteRole,
} from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { ModelListFallback } from './ModelListFallback.tsx';
import { ModelPartPanel } from './ModelPartPanel.tsx';
import { ModelReportSection } from './ModelReportSection.tsx';
import { ModelViewerCanvas } from './ModelViewerCanvas.tsx';
import {
  filterVisibleParts,
  recordPartStep,
  TRADE_ORDER,
  togglePartPlanned,
  tomorrowIsoDate,
  undoLastPartStep,
} from './modelActions.ts';
import css from './modelProgress.module.css';
import {
  MODEL_TRADE_LABELS,
  MODEL_ZONE_LABELS,
  MODEL_ZONES,
  type ModelZone,
  modelText,
  modelStrings as ms,
} from './modelStrings.ts';
import { createSampleBuildModel } from './sampleBuildModel.ts';

export interface ModelProgressViewProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onUpdateProject: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
}

function ModelEmptyState({
  lang,
  busy,
  onLoadSample,
}: {
  lang: SiteLanguage;
  busy: boolean;
  onLoadSample: () => void;
}) {
  return (
    <section class={css.emptyCard}>
      <h2 class={css.heading}>{modelText(ms.noModelTitle, lang)}</h2>
      <p class={css.soft}>{modelText(ms.noModelBody, lang)}</p>
      <button
        type="button"
        class={`${css.pillBtn} ${css.goBtn}`}
        disabled={busy}
        onClick={onLoadSample}
      >
        {modelText(ms.loadSampleModelBtn, lang)}
      </button>
    </section>
  );
}

function ModelFilterBar(props: {
  zone: ModelZone;
  roomId: string;
  trade: '' | BuildTrade;
  rooms: BuildRoom[];
  lang: SiteLanguage;
  onZone: (z: ModelZone) => void;
  onRoom: (id: string) => void;
  onTrade: (t: '' | BuildTrade) => void;
}) {
  const { zone, roomId, trade, rooms, lang, onZone, onRoom, onTrade } = props;
  return (
    <div class={css.filterBar}>
      <div class={css.row}>
        {MODEL_ZONES.map((z) => (
          <button
            key={z}
            type="button"
            class={css.pillBtn}
            aria-pressed={zone === z}
            onClick={() => onZone(z)}
          >
            {modelText(MODEL_ZONE_LABELS[z], lang)}
          </button>
        ))}
      </div>
      <div class={css.row}>
        <select
          class={css.roomSelect}
          aria-label={modelText(ms.roomSelectLabel, lang)}
          value={roomId}
          onChange={(e) => onRoom(e.currentTarget.value)}
        >
          <option value="">{modelText(ms.allRooms, lang)}</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {lang === 'hi' ? (r.name.split(' / ')[1] ?? r.name) : r.name.split(' / ')[0]}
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

function ModelHeaderBar(props: {
  lang: SiteLanguage;
  showList: boolean;
  webglFailed: boolean;
  onListMode: (v: boolean) => void;
}) {
  const { lang, showList, webglFailed, onListMode } = props;
  return (
    <div class={css.headerRow}>
      <h2 class={css.heading}>{modelText(ms.heading, lang)}</h2>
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
      </div>
    </div>
  );
}

function ModelContentGrid(props: {
  showList: boolean;
  webglFailed: boolean;
  filteredParts: BuildModel['parts'];
  visibleParts: BuildModel['parts'];
  model: BuildModel;
  zone: ModelZone;
  roomId: string;
  trade: '' | BuildTrade;
  selectedId: string;
  statusLook: boolean;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onSelect: (id: string) => void;
  onToggleLook: () => void;
  onWebglFailed: () => void;
  onUpdateModel: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
}) {
  const { model, selectedId, lang, role, busy, onUpdateModel } = props;
  const selectedPart = model.parts.find((p) => p.id === selectedId) ?? null;
  return (
    <div class={css.mainGrid}>
      {props.showList ? (
        <ModelListFallback
          parts={props.filteredParts}
          rooms={model.rooms}
          selectedId={selectedId}
          lang={lang}
          role={role}
          notice={props.webglFailed ? modelText(ms.webglUnavailable, lang) : undefined}
          onSelectPart={props.onSelect}
        />
      ) : (
        <ModelViewerCanvas
          parts={props.visibleParts}
          zone={props.zone}
          roomId={props.roomId}
          trade={props.trade}
          selectedId={selectedId}
          statusLook={props.statusLook}
          lang={lang}
          onSelectPart={props.onSelect}
          onToggleLook={props.onToggleLook}
          onWebglUnavailable={props.onWebglFailed}
        />
      )}
      <ModelPartPanel
        part={selectedPart}
        allParts={model.parts}
        rooms={model.rooms}
        lang={lang}
        role={role}
        busy={busy}
        onRecordStep={(payload) => onUpdateModel((m) => recordPartStep(m, payload.partId, payload))}
        onUndo={(id) => onUpdateModel((m) => undoLastPartStep(m, id))}
        onToggleTomorrow={(id) => onUpdateModel((m) => togglePartPlanned(m, id, tomorrowIsoDate()))}
      />
    </div>
  );
}

function useSelectedPart(
  filteredParts: BuildModel['parts'],
  selectedId: string,
  setSelectedId: (id: string) => void,
  deps: readonly unknown[],
) {
  useEffect(() => {
    if (!filteredParts.length) return setSelectedId('');
    if (filteredParts.some((p) => p.id === selectedId)) return;
    const preferred =
      filteredParts.find(
        (p) => p.log.length > 0 && p.log.length < BUILD_PART_STEPS[p.kind].length,
      ) ??
      filteredParts.find((p) => p.log.length === 0) ??
      filteredParts[0];
    setSelectedId(preferred?.id ?? '');
  }, deps);
}

function useModelViewState() {
  const [zone, setZone] = useState<ModelZone>('0');
  const [roomId, setRoomId] = useState('');
  const [trade, setTrade] = useState<'' | BuildTrade>('');
  const [selectedId, setSelectedId] = useState('');
  const [statusLook, setStatusLook] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  return {
    zone,
    setZone,
    roomId,
    setRoomId,
    trade,
    setTrade,
    selectedId,
    setSelectedId,
    statusLook,
    setStatusLook,
    listMode,
    setListMode,
    webglFailed,
    setWebglFailed,
  };
}

function ModelActiveBody(props: {
  model: BuildModel;
  visibleParts: BuildModel['parts'];
  filteredParts: BuildModel['parts'];
  state: ReturnType<typeof useModelViewState>;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  isSample: boolean;
  onUpdateProject: ModelProgressViewProps['onUpdateProject'];
}) {
  const { model, visibleParts, filteredParts, state: s, lang, role, busy, isSample } = props;
  const showList = s.listMode || s.webglFailed;
  const onWebglFailed = () => {
    s.setWebglFailed(true);
    s.setListMode(true);
  };
  const onUpdateModel = (fn: (m: BuildModel) => BuildModel) =>
    props.onUpdateProject((curr) => ({ ...curr, buildModel: fn(curr.buildModel ?? model) }));
  return (
    <div class={css.root}>
      <ModelHeaderBar
        lang={lang}
        showList={showList}
        webglFailed={s.webglFailed}
        onListMode={s.setListMode}
      />
      <ModelFilterBar
        zone={s.zone}
        roomId={s.roomId}
        trade={s.trade}
        rooms={model.rooms}
        lang={lang}
        onZone={s.setZone}
        onRoom={s.setRoomId}
        onTrade={s.setTrade}
      />
      <ModelContentGrid
        showList={showList}
        webglFailed={s.webglFailed}
        filteredParts={filteredParts}
        visibleParts={visibleParts}
        model={model}
        zone={s.zone}
        roomId={s.roomId}
        trade={s.trade}
        selectedId={s.selectedId}
        statusLook={s.statusLook}
        lang={lang}
        role={role}
        busy={busy}
        onSelect={s.setSelectedId}
        onToggleLook={() => s.setStatusLook((v) => !v)}
        onWebglFailed={onWebglFailed}
        onUpdateModel={onUpdateModel}
      />
      <ModelReportSection
        visibleParts={visibleParts}
        allParts={model.parts}
        rooms={model.rooms}
        zone={s.zone}
        roomId={s.roomId}
        lang={lang}
        role={role}
        isSample={isSample}
      />
    </div>
  );
}

export function ModelProgressView(props: ModelProgressViewProps) {
  const { project, lang, role, busy, onUpdateProject } = props;
  const s = useModelViewState();
  const model = project.buildModel;
  const visibleParts = model ? filterVisibleParts(model.parts, s.zone, s.roomId) : [];
  const filteredParts = s.trade
    ? visibleParts.filter((p) => BUILD_PART_TRADE[p.kind] === s.trade)
    : visibleParts;
  useSelectedPart(filteredParts, s.selectedId, s.setSelectedId, [
    s.zone,
    s.roomId,
    s.trade,
    model?.parts.length,
  ]);
  if (!model) {
    return (
      <ModelEmptyState
        lang={lang}
        busy={busy}
        onLoadSample={() =>
          void onUpdateProject((curr) => ({ ...curr, buildModel: createSampleBuildModel() }))
        }
      />
    );
  }
  return (
    <ModelActiveBody
      model={model}
      visibleParts={visibleParts}
      filteredParts={filteredParts}
      state={s}
      lang={lang}
      role={role}
      busy={busy}
      isSample={project.id.startsWith('sample-')}
      onUpdateProject={onUpdateProject}
    />
  );
}
