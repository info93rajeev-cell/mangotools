import type { SiteIssue, SiteManagement } from '@mangotools/runtime';
import { useState } from 'preact/hooks';
import { Button } from '../../../primitives/Button.tsx';
import { Field } from '../../../primitives/Field.tsx';
import { TextInput } from '../../../primitives/inputs.tsx';
import { photoError } from '../model/photoStrings.ts';
import { PhotoList, PhotoPicker, usePhotoDraft } from '../model/StepPhotos.tsx';
import type { ContractProps } from './ContractPanel.tsx';
import page from './ownerPage.module.css';
import { pageStrings as pg } from './ownerPageStrings.ts';
import { formatSiteDate, localTodayIso } from './siteFormat.ts';
import { addIssue, closeIssue } from './siteIssues.ts';
import type { SiteLanguage } from './siteStrings.ts';
import { stageFullName } from './stageDependencies.ts';

type Props = Pick<ContractProps, 'site' | 'lang' | 'busy' | 'onUpdateSite'>;

function IssueForm({ site, lang, busy, onUpdateSite, onDone }: Props & { onDone: () => void }) {
  const draft = usePhotoDraft();
  const [text, setText] = useState('');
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
      ...(draft.photos.length ? { photos: draft.photos } : {}),
    };
    try {
      await onUpdateSite((prev) => addIssue(prev, issue));
      draft.clear();
      onDone();
    } catch (caught) {
      setError(photoError(caught, lang));
    }
  };
  return (
    <form class={page.stack} onSubmit={(event) => void save(event)}>
      <Field id="cp-issue-text" label={pg.issueWhat[lang]} error={error || undefined}>
        <TextInput
          id="cp-issue-text"
          value={text}
          maxLength={400}
          placeholder={pg.issueExample[lang]}
          onValue={(value) => {
            setText(value);
            setError('');
          }}
        />
      </Field>
      <PhotoPicker lang={lang} draft={draft} busy={busy} />
      <div class={page.actions}>
        <Button type="submit" size="sm" variant="primary" disabled={busy || draft.reading}>
          {pg.issueSave[lang]}
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          {pg.close[lang]}
        </Button>
      </div>
    </form>
  );
}

function IssueRow({ issue, site, lang, busy, onUpdateSite }: Props & { issue: SiteIssue }) {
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
  const [open, setOpen] = useState(false);
  const all = [...(site.issues ?? [])].reverse();
  const rows = [...all.filter((i) => !i.closedOn), ...all.filter((i) => i.closedOn)];
  return (
    <section class={page.card} aria-labelledby="site-issues-heading">
      <div class={page.stageLine}>
        <h3 id="site-issues-heading">{pg.issues[lang]}</h3>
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
