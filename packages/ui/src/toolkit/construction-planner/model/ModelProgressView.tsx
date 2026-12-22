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
import { type PartGuards, usePartGuards } from './modelGuards.ts';
import css from './modelProgress.module.css';
import {
  MODEL_TRADE_LABELS,
  type ModelZone,
  modelText,
  modelZones,
  modelStrings as ms,
  zoneLabel,
} from './modelStrings.ts';

export interface ModelProgressViewProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onUpdateProject: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenDrawings: () => void;
}

function ModelEmptyState({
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

function ModelFilterBar(props: {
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
            onClick={() => onZone(z)}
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
  notice: string | undefined;
  guards: PartGuards;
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
          notice={props.notice}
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
        guards={props.guards}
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
  guards: PartGuards;
  onUpdateProject: ModelProgressViewProps['onUpdateProject'];
}) {
  const { model, visibleParts, filteredParts, state: s, lang, role, busy, isSample } = props;
  const noPositions = !model.parts.some((part) => part.boxes.length > 0);
  const showList = s.listMode || s.webglFailed || noPositions;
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
        webglFailed={s.webglFailed || noPositions}
        onListMode={s.setListMode}
      />
      <ModelFilterBar
        zone={s.zone}
        roomId={s.roomId}
        trade={s.trade}
        rooms={model.rooms}
        parts={model.parts}
        lang={lang}
        onZone={s.setZone}
        onRoom={s.setRoomId}
        onTrade={s.setTrade}
      />
      <ModelContentGrid
        showList={showList}
        notice={
          s.webglFailed
            ? modelText(ms.webglUnavailable, lang)
            : noPositions
              ? modelText(ms.noPositionsNotice, lang)
              : undefined
        }
        guards={props.guards}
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
        guards={props.guards}
      />
    </div>
  );
}

export function ModelProgressView(props: ModelProgressViewProps) {
  const { project, lang, role, busy, onUpdateProject } = props;
  const s = useModelViewState();
  const model = project.buildModel;
  const guards = usePartGuards(project);
  const visibleParts = model ? filterVisibleParts(model.parts, s.zone, s.roomId) : [];
  const zones = modelZones(model?.parts ?? []);
  useEffect(() => {
    if (model?.parts.length && !zones.includes(s.zone)) s.setZone(zones[0] ?? 'all');
  }, [model?.parts.length]);
  const filteredParts = s.trade
    ? visibleParts.filter((p) => BUILD_PART_TRADE[p.kind] === s.trade)
    : visibleParts;
  useSelectedPart(filteredParts, s.selectedId, s.setSelectedId, [
    s.zone,
    s.roomId,
    s.trade,
    model?.parts.length,
  ]);
  if (!model?.parts.length) {
    return <ModelEmptyState lang={lang} onOpenDrawings={props.onOpenDrawings} />;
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
      guards={guards}
      onUpdateProject={onUpdateProject}
    />
  );
}
