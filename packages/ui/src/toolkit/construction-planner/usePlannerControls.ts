import { useState } from 'preact/hooks';
import type { MemberType, PlannerTab } from './types.ts';
export function usePlannerControls() {
  const [activeTab, setActiveTab] = useState<PlannerTab>('setup');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTarget, setUploadTarget] = useState<string | null>(null);
  const [selectedMemberType, setSelectedMemberType] = useState<MemberType>('footing');
  const [isProjectChanging, setIsProjectChanging] = useState(false);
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
