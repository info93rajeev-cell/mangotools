import type { SiteIssue, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { Select, TextInput } from '../../../primitives/inputs.tsx';
import { CardIcon } from '../CardIcon.tsx';
import { photoError } from '../model/photoStrings.ts';
import { PhotoList, PhotoPicker, usePhotoDraft } from '../model/StepPhotos.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import { DraftNote } from './DraftNote.tsx';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { sharePicture } from './pictureShare.ts';
import { shareText } from './StageSlipModal.tsx';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { addIssue, closeIssue, setIssueTrade } from './siteIssues.ts';
import { issueSlip, TRADES, tradeName } from './siteSlip.ts';
import { siteSlipStrings as sl } from './siteSlipStrings.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';
import { TradeChips } from './TradeChips.tsx';
import { hasFormDraft, useFormDraft } from './useFormDraft.ts';

type Props = Pick<ContractProps, 'site' | 'lang' | 'busy' | 'onUpdateSite'> & {
  projectId: string;
  projectName: string;
};

const draftKey = (projectId: string) => `issue:${projectId}`;

function IssueForm(props: Props & { onDone: () => void }) {
  const { site, lang, busy, projectId, onUpdateSite, onDone } = props;
  const draft = usePhotoDraft();
  const typed = useFormDraft(draftKey(projectId), { text: '', trade: '' });
  const { text, trade } = typed.values;
  const [error, setError] = useState('');
  const current = site.stages.find((stage) => stage.status === 'in-progress');
  const save = async (event: Event) => {
    event.preventDefault();
    if (!text.trim()) return setError(pg.issueEmpty[lang]);
    const issue: SiteIssue = {
      id: crypto.randomUUID(),
      date: localTodayIso(),
      description: text,
      ...(current ? { stageId: current.id } : {}),
      ...(trade ? { trade } : {}),
      ...(draft.photos.length ? { photos: draft.photos } : {}),
    };
    try {
      await onUpdateSite((prev) => addIssue(prev, issue));
      draft.clear();
      typed.clear();
      onDone();
    } catch (caught) {
      setError(photoError(caught, lang));
    }
  };
  return (
    <form class={page.stack} onSubmit={(event) => void save(event)}>
      <DraftNote draft={typed} lang={lang} />
      <Field id="cp-issue-text" label={pg.issueWhat[lang]} error={error || undefined}>
        <TextInput
          id="cp-issue-text"
          value={text}
          maxLength={400}
          placeholder={pg.issueExample[lang]}
          onValue={(value) => {
            typed.change({ text: value });
            setError('');
          }}
        />
      </Field>
      <TradeChips value={trade} lang={lang} onPick={(next) => typed.change({ trade: next })} />
      <PhotoPicker lang={lang} draft={draft} busy={busy} />
      <div class={page.actions}>
        <Button type="submit" size="sm" variant="primary" disabled={busy || draft.reading}>
          {pg.issueSave[lang]}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            typed.clear();
            onDone();
          }}
        >
          {pg.close[lang]}
        </Button>
      </div>
    </form>
  );
}

/** Whose job the repair is, and one button that sends it to that person. */
function IssueSend({
  issue,
  site,
  lang,
  busy,
  projectName,
  onUpdateSite,
}: Props & { issue: SiteIssue }) {
  const [status, setStatus] = useState('');
  const id = `issue-trade-${issue.id}`;
  const own = issue.trade && !TRADES.some((item) => item === issue.trade) ? [issue.trade] : [];
  const send = async () => {
    const sheet = issueSlip(projectName, site, issue, lang);
    setStatus(shareText(await sharePicture(sheet, `repair-${issue.date}.jpg`), lang));
  };
  return (
    <>
      <div class={page.actions}>
        <label class="visually-hidden" for={id}>
          {sl.tradePick[lang]}: {issue.description}
        </label>
        <Select
          id={id}
          value={issue.trade ?? ''}
          disabled={busy}
          style={{ width: 'auto' }}
          options={[
            { value: '', label: `${sl.tradePick[lang]}?` },
            ...[...TRADES, ...own].map((value) => ({ value, label: tradeName(value, lang) })),
          ]}
          onValue={(trade) => void onUpdateSite((prev) => setIssueTrade(prev, issue.id, trade))}
        />
        <Button size="sm" icon="share-2" onClick={() => void send()}>
          {sl.sendBtn[lang]}
        </Button>
      </div>
      {status && (
        <p class={page.muted} role="status">
          {status}
        </p>
      )}
    </>
  );
}

function IssueRow(props: Props & { issue: SiteIssue }) {
  const { issue, site, lang, busy, onUpdateSite } = props;
  const [by, setBy] = useState<string | null>(null);
  const stage = site.stages.find((item) => item.id === issue.stageId);
  return (
    <li class={page.stack}>
      <div>
        <strong>{issue.description}</strong>
        <p class={page.muted}>
          {formatSiteDate(issue.date, lang)}
          {stage ? ` · ${stageFullName(stage, lang, site.role)}` : ''}
          {issue.closedOn
            ? ` · ✓ ${pg.issueClosed[lang]} ${formatSiteDate(issue.closedOn, lang)}, ${issue.closedBy}`
            : ''}
        </p>
      </div>
      {issue.photos?.length ? <PhotoList photos={issue.photos} lang={lang} /> : null}
      {!issue.closedOn && <IssueSend {...props} />}
      {!issue.closedOn && by === null && (
        <div>
          <Button size="sm" disabled={busy} onClick={() => setBy('')}>
            {pg.issueFixed[lang]}
          </Button>
        </div>
      )}
      {by !== null && !issue.closedOn && (
        <div class={page.stack}>
          <Field id={`close-${issue.id}`} label={pg.issueWho[lang]}>
            <TextInput id={`close-${issue.id}`} value={by} maxLength={160} onValue={setBy} />
          </Field>
          <div>
            <Button
              size="sm"
              disabled={busy || !by.trim()}
              onClick={() =>
                void onUpdateSite((prev) => closeIssue(prev, issue.id, by, localTodayIso()))
              }
            >
              {pg.issueClose[lang]}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** Write a fault in a minute, with or without a 3D model. Open ones stay on top. */
export function SiteIssuesPanel(props: Props) {
  const { site, lang } = props;
  const [open, setOpen] = useState(() => hasFormDraft(draftKey(props.projectId)));
  const all = [...(site.issues ?? [])].reverse();
  const rows = [...all.filter((i) => !i.closedOn), ...all.filter((i) => i.closedOn)];
  return (
    <section class={page.card} aria-labelledby="site-issues-heading">
      <div class={page.stageLine}>
        <h3 id="site-issues-heading">
          <CardIcon name="wrench" />
          {pg.issues[lang]}
        </h3>
        {!open && (
          <Button size="sm" icon="triangle-alert" onClick={() => setOpen(true)}>
            {pg.issueAdd[lang]}
          </Button>
        )}
      </div>
      {open && <IssueForm {...props} onDone={() => setOpen(false)} />}
      {rows.length > 0 && (
        <ul class={page.issueList}>
          {rows.map((issue) => (
            <IssueRow key={issue.id} {...props} issue={issue} />
          ))}
        </ul>
      )}
    </section>
  );
}
