import type { SiteRole } from '@mangotools/runtime';
import { Button } from '../../../primitives/Button.tsx';
import { Icon } from '../../../primitives/Icon.tsx';
import { SiteLangSwitch } from './SiteLangSwitch.tsx';
import css from './sitePlanner.module.css';
import { pickText, type SiteLanguage, siteStrings as s } from './siteStrings.ts';

interface SiteModeBarProps {
  role: SiteRole;
  lang: SiteLanguage;
  busy: boolean;
  onChangeLang: (lang: SiteLanguage) => void;
  onSwitchRole: (role: SiteRole) => void;
}

export function SiteModeBar({ role, lang, busy, onChangeLang, onSwitchRole }: SiteModeBarProps) {
  const nextRole: SiteRole = role === 'owner' ? 'engineer' : 'owner';
  const badgeText =
    role === 'owner' ? pickText(s.ownerBadge, lang) : pickText(s.engineerBadge, lang);
  const switchText =
    role === 'owner' ? pickText(s.switchToEngineer, lang) : pickText(s.switchToOwner, lang);

  return (
    <div class={`${css.modeBar} no-print`}>
      <div class={css.modeCluster}>
        <span class={css.modeBadge}>
          <Icon name={role === 'owner' ? 'users' : 'hard-hat'} />
          <span>{badgeText}</span>
        </span>
        <Button
          variant="secondary"
          disabled={busy}
          icon={nextRole === 'engineer' ? 'hard-hat' : 'users'}
          onClick={() => onSwitchRole(nextRole)}
        >
          {switchText}
        </Button>
      </div>
      <SiteLangSwitch lang={lang} onChange={onChangeLang} />
    </div>
  );
}
