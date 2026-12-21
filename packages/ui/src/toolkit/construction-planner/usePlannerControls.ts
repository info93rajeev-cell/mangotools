import { useState } from 'preact/hooks';
import { readSiteLanguage, type SiteLanguage, writeSiteLanguage } from './site/siteStrings.ts';
import type { MemberType, WorkspaceTab } from './types.ts';

export function usePlannerControls() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('setup');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTarget, setUploadTarget] = useState<string | null>(null);
  const [selectedMemberType, setSelectedMemberType] = useState<MemberType>('footing');
  const [isProjectChanging, setIsProjectChanging] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [siteLang, setSiteLangState] = useState<SiteLanguage>(() => readSiteLanguage());
  const [backupNoticeTick, setBackupNoticeTick] = useState(0);

  const setSiteLang = (next: SiteLanguage) => {
    setSiteLangState(next);
    writeSiteLanguage(next);
  };

  return {
    isProjectChanging,
    setIsProjectChanging,
    activeTab,
    setActiveTab,
    isExportModalOpen,
    setIsExportModalOpen,
    isUploadModalOpen,
    setIsUploadModalOpen,
    uploadTarget,
    selectedMemberType,
    wizardOpen,
    setWizardOpen,
    siteLang,
    setSiteLang,
    backupNoticeTick,
    bumpBackupNotice: () => setBackupNoticeTick((n) => n + 1),
    openDrawingUpload: () => {
      setUploadTarget(null);
      setIsUploadModalOpen(true);
    },
    reattachDrawing: (id: string) => {
      setUploadTarget(id);
      setIsUploadModalOpen(true);
    },
    chooseMemberType: (type: MemberType) => {
      setSelectedMemberType(type);
      setActiveTab('concrete-rebar');
    },
  };
}
