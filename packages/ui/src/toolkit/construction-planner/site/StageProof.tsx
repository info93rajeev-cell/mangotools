import { MAX_STAGE_PHOTOS, type SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { PhotoList, PhotoPicker, usePhotoDraft } from '../model/StepPhotos.tsx';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { StageSlipModal } from './StageSlipModal.tsx';
import { siteSlipStrings as sl } from './siteSlipStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import type { SiteStageRecord } from './stageDependencies.ts';
import type { FlowSite } from './stageOrder.ts';

interface PhotoProps {
  stage: SiteStageRecord;
  lang: SiteLanguage;
  busy: boolean;
  onPatchStage: (updater: (prev: SiteStageRecord) => SiteStageRecord) => void;
}

function StagePhotoForm({
  stage,
  lang,
  busy,
  onPatchStage,
  onDone,
}: PhotoProps & { onDone: () => void }) {
  const draft = usePhotoDraft();
  const room = MAX_STAGE_PHOTOS - (stage.photos?.length ?? 0);
  const tooMany = draft.photos.length > room;
  const save = () => {
    onPatchStage((prev) => ({ ...prev, photos: [...(prev.photos ?? []), ...draft.photos] }));
    draft.clear();
    onDone();
  };
  return (
    <div class={page.stack}>
      <PhotoPicker title={sl.addPhoto[lang]} lang={lang} draft={draft} busy={busy} />
      {tooMany && <p role="alert">{sl.photosFullFmt(MAX_STAGE_PHOTOS, lang)}</p>}
      <div class={page.actions}>
        <Button
          size="sm"
          variant="primary"
          disabled={busy || draft.reading || !draft.photos.length || tooMany}
          onClick={save}
        >
          {sl.savePhotos[lang]}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          {pg.close[lang]}
        </Button>
      </div>
    </div>
  );
}

/** Photo and slip of one stage, for every house, also without drawings. */
export function StageProof(
  props: PhotoProps & {
    projectName: string;
    site: SiteManagement;
    flow: FlowSite;
    dates: { start: string; finish: string } | null;
  },
) {
  const { stage, lang, onPatchStage } = props;
  const [open, setOpen] = useState<'photo' | 'slip' | null>(null);
  const photos = stage.photos ?? [];
  const remove = (index: number) => {
    if (!window.confirm(sl.removePhotoAsk[lang])) return;
    onPatchStage((prev) => {
      const { photos: old = [], ...rest } = prev;
      const left = old.filter((_, i) => i !== index);
      return left.length ? { ...rest, photos: left } : rest;
    });
  };
  return (
    <section class={page.stack} data-stage-proof="">
      <div class={page.actions}>
        <Button size="sm" icon="camera" onClick={() => setOpen('photo')}>
          {sl.addPhoto[lang]}
        </Button>
        <Button size="sm" icon="share-2" onClick={() => setOpen('slip')}>
          {sl.openBtn[lang]}
        </Button>
      </div>
      {open === 'photo' && photos.length >= MAX_STAGE_PHOTOS && (
        <p role="status">{sl.photosFullFmt(MAX_STAGE_PHOTOS, lang)}</p>
      )}
      {open === 'photo' && photos.length < MAX_STAGE_PHOTOS && (
        <StagePhotoForm {...props} onDone={() => setOpen(null)} />
      )}
      {photos.length > 0 && (
        <div>
          <p class={page.muted}>
            {sl.photos[lang]} ({photos.length})
          </p>
          <PhotoList photos={photos} lang={lang} remove={remove} />
        </div>
      )}
      {open === 'slip' && <StageSlipModal {...props} onClose={() => setOpen(null)} />}
    </section>
  );
}
