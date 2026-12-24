import {
  BUILD_PART_STEPS,
  BUILD_PART_TRADE,
  type BuildModel,
  type BuildTrade,
  type ConstructionProject,
  type SiteRole,
} from '@mangotools/runtime';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { SiteLanguage } from '../site/siteStrings.ts';
import { ModelEmptyState, ModelFilterBar, ModelHeaderBar } from './ModelControls.tsx';
import { ModelListFallback } from './ModelListFallback.tsx';
import { ModelPartPanel } from './ModelPartPanel.tsx';
import { ModelReportSection } from './ModelReportSection.tsx';
import { ModelViewerCanvas } from './ModelViewerCanvas.tsx';
import { ModelWorkSlip } from './ModelWorkSlip.tsx';
import {
  filterVisibleParts,
  recordPartStep,
  togglePartPlanned,
  tomorrowIsoDate,
  undoLastPartStep,
} from './modelActions.ts';
import { type PartGuards, usePartGuards } from './modelGuards.ts';
import css from './modelProgress.module.css';
import { type ModelZone, modelText, modelZones, modelStrings as ms } from './modelStrings.ts';
import { OwnerNoModel } from './OwnerNoModel.tsx';
import { RoomWork } from './RoomWork.tsx';
import { buildWorkSlipData } from './workSlip.ts';

export interface ModelProgressViewProps {
  project: ConstructionProject;
  lang: SiteLanguage;
  role: SiteRole;
  busy: boolean;
  onUpdateProject: (updater: (p: ConstructionProject) => ConstructionProject) => Promise<void>;
  onOpenDrawings: () => void;
  onOpenWork?: () => void;
  onOpenSample?: () => void;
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
  snapshotRef: preact.RefObject<(() => string | null) | null>;
}) {
  const { model, selectedId, lang, role, busy, onUpdateModel } = props;
  const selectedPart = props.filteredParts.find((p) => p.id === selectedId) ?? null;
  return (
    <div class={css.mainGrid}>
      {props.showList ? (
        <ModelListFallback
          parts={props.filteredParts}
          rooms={model.rooms}
          faults={model.faults}
          selectedId={selectedId}
          lang={lang}
          role={role}
          notice={props.notice}
          floorsFrom={props.zone === 'all' ? model.parts : undefined}
          onSelectPart={props.onSelect}
        />
      ) : (
        <ModelViewerCanvas
          parts={props.visibleParts}
          allParts={model.parts}
          rooms={model.rooms}
          faults={model.faults}
          zone={props.zone}
          roomId={props.roomId}
          trade={props.trade}
          selectedId={selectedId}
          statusLook={props.statusLook}
          lang={lang}
          onSelectPart={props.onSelect}
          onToggleLook={props.onToggleLook}
          onWebglUnavailable={props.onWebglFailed}
          snapshotRef={props.snapshotRef}
        />
      )}
      <ModelPartPanel
        wallsCarrySlab={model.wallsCarrySlab}
        part={selectedPart}
        allParts={model.parts}
        rooms={model.rooms}
        faults={model.faults}
        lang={lang}
        role={role}
        busy={busy}
        guards={props.guards}
        onRecordStep={(payload) => onUpdateModel((m) => recordPartStep(m, payload.partId, payload))}
        onUndo={(id, photoStepId) => onUpdateModel((m) => undoLastPartStep(m, id, photoStepId))}
        onToggleTomorrow={(id) => onUpdateModel((m) => togglePartPlanned(m, id, tomorrowIsoDate()))}
        onUpdateModel={onUpdateModel}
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
  const [slipOpen, setSlipOpen] = useState(false);
  const [slipImage, setSlipImage] = useState<string | null>(null);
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
    slipOpen,
    setSlipOpen,
    slipImage,
    setSlipImage,
  };
}

function modelNoticeText(webglFailed: boolean, noPositions: boolean, lang: SiteLanguage) {
  if (webglFailed) return modelText(ms.webglUnavailable, lang);
  if (noPositions) return modelText(ms.noPositionsNotice, lang);
  return undefined;
}

function ModelWorkSlipPortal(props: {
  workers: readonly string[] | undefined;
  open: boolean;
  projectName: string;
  model: BuildModel;
  filteredParts: BuildModel['parts'];
  state: ReturnType<typeof useModelViewState>;
  guards: PartGuards;
  lang: SiteLanguage;
}) {
  const { open, projectName, model, filteredParts, state: s, guards, lang } = props;
  if (!open) return null;
  const slip = buildWorkSlipData({
    projectName,
    filteredParts,
    allParts: model.parts,
    rooms: model.rooms,
    faults: model.faults,
    zone: s.zone,
    roomId: s.roomId,
    trade: s.trade,
    guards,
    lang,
  });
  return (
    <ModelWorkSlip
      slip={slip}
      startTrade={s.trade}
      workers={props.workers}
      imageDataUrl={s.slipImage}
      lang={lang}
      onClose={() => s.setSlipOpen(false)}
    />
  );
}

interface ActiveBodyProps {
  workers?: readonly string[];
  projectName: string;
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
}

function ModelActiveContent(
  props: ActiveBodyProps & {
    showList: boolean;
    noPositions: boolean;
    notice: string | undefined;
    snapshotRef: preact.RefObject<(() => string | null) | null>;
    onOpenSlip: () => void;
    onWebglFailed: () => void;
    onUpdateModel: (fn: (m: BuildModel) => BuildModel) => Promise<void>;
  },
) {
  const { model, visibleParts, filteredParts, state: s, lang, role, busy, isSample } = props;
  return (
    <div class={`${css.root} ${s.slipOpen ? 'no-print' : ''}`}>
      <ModelHeaderBar
        lang={lang}
        showList={props.showList}
        webglFailed={s.webglFailed || props.noPositions}
        onListMode={s.setListMode}
        onOpenSlip={props.onOpenSlip}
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
      {!props.showList && filteredParts.some((part) => !part.boxes.length) && (
        <p class={css.soft}>{modelText(ms.somePositionsMissing, lang)}</p>
      )}
      <ModelContentGrid
        showList={props.showList}
        notice={props.notice}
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
        onWebglFailed={props.onWebglFailed}
        onUpdateModel={props.onUpdateModel}
        snapshotRef={props.snapshotRef}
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

function ModelActiveBody(props: ActiveBodyProps) {
  const { model, filteredParts, state: s, lang } = props;
  const snapshotRef = useRef<(() => string | null) | null>(null);
  const noPositions = !model.parts.some((part) => part.boxes.length > 0);
  const showList = s.listMode || s.webglFailed || noPositions;
  const onWebglFailed = () => {
    s.setWebglFailed(true);
    s.setListMode(true);
  };
  const onUpdateModel = (fn: (m: BuildModel) => BuildModel) =>
    props.onUpdateProject((curr) => ({ ...curr, buildModel: fn(curr.buildModel ?? model) }));
  const onOpenSlip = () => {
    s.setSlipImage(showList ? null : (snapshotRef.current?.() ?? null));
    s.setSlipOpen(true);
  };
  return (
    <>
      <ModelActiveContent
        {...props}
        showList={showList}
        noPositions={noPositions}
        notice={modelNoticeText(s.webglFailed, noPositions, lang)}
        snapshotRef={snapshotRef}
        onOpenSlip={onOpenSlip}
        onWebglFailed={onWebglFailed}
        onUpdateModel={onUpdateModel}
      />
      <ModelWorkSlipPortal
        workers={props.workers}
        open={s.slipOpen}
        projectName={props.projectName}
        model={model}
        filteredParts={filteredParts}
        state={s}
        guards={props.guards}
        lang={lang}
      />
    </>
  );
}

function NoModel(props: ModelProgressViewProps) {
  const { lang, role, onOpenWork, onOpenSample, onOpenDrawings } = props;
  return role === 'owner' && onOpenWork && onOpenSample ? (
    <OwnerNoModel {...{ lang, onOpenWork, onOpenSample, onOpenDrawings }} />
  ) : (
    <ModelEmptyState lang={lang} onOpenDrawings={onOpenDrawings} />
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
  // A house typed in by hand has no picture, so adding rooms stays open for the next one.
  const typedHouse = !model?.parts.some((part) => part.boxes.length > 0);
  return (
    <>
      {model?.parts.length ? (
        <ModelActiveBody
          projectName={project.name}
          workers={project.site?.workers.filter((w) => w.active).map((w) => w.name)}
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
      ) : (
        <NoModel {...props} />
      )}
      <RoomWork
        lang={lang}
        model={model}
        update={onUpdateProject}
        storeys={project.site?.plan?.storeys}
        open={typedHouse}
      />
    </>
  );
}
