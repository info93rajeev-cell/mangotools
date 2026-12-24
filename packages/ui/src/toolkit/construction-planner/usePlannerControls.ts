import { useEffect, useState } from 'preact/hooks';
import type { NewMemberSeed } from './AssignMarkModal.tsx';
import type { MemberInput } from './memberDraft.ts';
import { readSiteLanguage, type SiteLanguage, writeSiteLanguage } from './site/siteStrings.ts';
import type { MemberType, WorkspaceTab } from './types.ts';
import { useTabHistory } from './useBackLayer.ts';

export interface FocusedDrawingTarget {
  drawingId: string;
  memberId?: string;
}

/** What a print button means: the whole report, the owner's page, or the bar list alone. */
export type PrintTarget = 'all' | 'site' | 'bbs';

export interface ReportSectionFlags {
  overview: boolean;
  quantities: boolean;
  progress: boolean;
}

const DEFAULT_REPORT_SECTIONS: ReportSectionFlags = {
  overview: true,
  quantities: true,
  progress: true,
};

function createControlHandlers(state: {
  setUploadTarget: (id: string | null) => void;
  setIsUploadModalOpen: (open: boolean) => void;
  setEditingMember: (m: MemberInput | null) => void;
  setPendingNewMember: (seed: NewMemberSeed | null) => void;
  setSelectedMemberType: (t: MemberType) => void;
  setActiveTab: (tab: WorkspaceTab) => void;
  setFocusedDrawing: (target: FocusedDrawingTarget | null) => void;
}) {
  return {
    openDrawingUpload: () => {
      state.setUploadTarget(null);
      state.setIsUploadModalOpen(true);
    },
    reattachDrawing: (id: string) => {
      state.setUploadTarget(id);
      state.setIsUploadModalOpen(true);
    },
    chooseMemberType: (type: MemberType) => {
      state.setEditingMember(null);
      state.setPendingNewMember(null);
      state.setSelectedMemberType(type);
      state.setActiveTab('concrete-rebar');
    },
    openEditMember: (member: MemberInput) => {
      state.setPendingNewMember(null);
      state.setEditingMember(member);
      state.setSelectedMemberType(member.memberType);
      state.setActiveTab('concrete-rebar');
    },
    startNewMemberFromDrawing: (seed: NewMemberSeed) => {
      state.setEditingMember(null);
      state.setPendingNewMember(seed);
      state.setSelectedMemberType(seed.memberType);
      state.setActiveTab('concrete-rebar');
    },
    openDrawingAt: (drawingId: string, memberId?: string) => {
      state.setFocusedDrawing({ drawingId, memberId });
      state.setActiveTab('drawings');
    },
  };
}

/** A forgotten day, opened from the Today page. From the tab bar the labour page starts with today. */
function useAttendanceDay({
  activeTab,
  setActiveTab,
}: Pick<ReturnType<typeof useTabHistory>, 'activeTab' | 'setActiveTab'>) {
  const [attendanceDay, setAttendanceDay] = useState<string | null>(null);
  useEffect(() => {
    if (activeTab !== 'labour') setAttendanceDay(null);
  }, [activeTab]);
  return {
    attendanceDay,
    openAttendanceDay: (day: string) => {
      setAttendanceDay(day);
      setActiveTab('labour');
    },
  };
}

function useDeleteQuestion() {
  const [deleteAsked, setDeleteAsked] = useState(false);
  return { deleteAsked, setDeleteAsked };
}

export function usePlannerControls() {
  const tabs = useTabHistory('setup');
  const { setActiveTab } = tabs;
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTarget, setUploadTarget] = useState<string | null>(null);
  const [selectedMemberType, setSelectedMemberType] = useState<MemberType>('footing');
  const [editingMember, setEditingMember] = useState<MemberInput | null>(null);
  const [pendingNewMember, setPendingNewMember] = useState<NewMemberSeed | null>(null);
  const [focusedDrawing, setFocusedDrawing] = useState<FocusedDrawingTarget | null>(null);
  const [isProjectChanging, setIsProjectChanging] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const extra = { ...useAttendanceDay(tabs), ...useDeleteQuestion() };
  const [wizardMode, setWizardMode] = useState<'create' | 'edit'>('edit');
  const [siteLang, setSiteLangState] = useState<SiteLanguage>(() => readSiteLanguage());
  const [backupNoticeTick, setBackupNoticeTick] = useState(0);
  const [reportSections, setReportSections] = useState<ReportSectionFlags>(DEFAULT_REPORT_SECTIONS);

  const [printTarget, setPrintTarget] = useState<PrintTarget>('all');

  return {
    printTarget,
    setPrintTarget,
    isProjectChanging,
    setIsProjectChanging,
    ...tabs,
    isExportModalOpen,
    setIsExportModalOpen,
    isUploadModalOpen,
    setIsUploadModalOpen,
    uploadTarget,
    selectedMemberType,
    editingMember,
    setEditingMember,
    pendingNewMember,
    setPendingNewMember,
    focusedDrawing,
    setFocusedDrawing,
    ...extra,
    wizardOpen,
    setWizardOpen,
    wizardMode,
    openWizard: (mode: 'create' | 'edit' = 'edit') => {
      setWizardMode(mode);
      setWizardOpen(true);
    },
    siteLang,
    setSiteLang: (next: SiteLanguage) => {
      setSiteLangState(next);
      writeSiteLanguage(next);
    },
    backupNoticeTick,
    bumpBackupNotice: () => setBackupNoticeTick((n) => n + 1),
    reportSections,
    toggleReportSection: (key: keyof ReportSectionFlags) =>
      setReportSections((prev) => ({ ...prev, [key]: !prev[key] })),
    ...createControlHandlers({
      setUploadTarget,
      setIsUploadModalOpen,
      setEditingMember,
      setPendingNewMember,
      setSelectedMemberType,
      setActiveTab,
      setFocusedDrawing,
    }),
  };
}
