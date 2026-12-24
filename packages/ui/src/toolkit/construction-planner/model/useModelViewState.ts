/** What is chosen on the 3D page: floor, room, trade, part and look. */
import { BUILD_PART_STEPS, type BuildModel, type BuildTrade } from '@mangotools/runtime';
import { useEffect, useState } from 'preact/hooks';
import type { ModelZone } from './modelStrings.ts';

export function useSelectedPart(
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

export function useModelViewState() {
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
