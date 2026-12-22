import type { SiteLanguage } from '../site/siteStrings.ts';
import type { Review } from './data.ts';
import { label } from './strings.ts';
export function DxfQuestions({ review: r, lang }: { review: Review; lang: SiteLanguage }) {
  const t = (k: string) => label(k, lang);
  const steps = r.stairs.filter((s) => Number(s.treadMm) < 250 || Number(s.riserMm) > 190);
  const differing = r.rooms.filter((room) => room.differs);
  const dimensions = new Set(steps.map((s) => [s.treadMm, s.riserMm].join(' / ')));
  return (
    <>
      <h4>{t('questions')}</h4>
      <ul>
        {!r.parts.some((p) => p.exterior && p.kind === 'door') && <li>{t('access')}</li>}
        {r.rooms.map((room) => (
          <>
            {!room.door && (
              <li>
                {room.name} · {t('door')}
              </li>
            )}
            {!room.outside && !/porch|parking|stair|store|garage|बरामदा|सीढ़ी/i.test(room.name) && (
              <li>
                {room.name} · {t('outside')}
              </li>
            )}
          </>
        ))}
        {differing.length > 0 && (
          <li>
            {t('size')}
            <details>
              <summary>
                {t('rooms')} ({differing.length})
              </summary>
              <ul>
                {differing.map((room) => (
                  <li key={room.id}>
                    {room.name} · {room.written?.join(' × ')} → {room.box.dx} × {room.box.dy}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        )}
        {dimensions.size > 0 && (
          <li>
            {t('steps')} · {[...dimensions].join(', ')} · {t('threshold')}
          </li>
        )}
      </ul>
      {r.unread.length > 0 && (
        <details>
          <summary>
            {t('unread')} ({r.unread.length})
          </summary>
          <ul>
            {r.unread.map((u, i) => (
              <li key={i}>
                {t(u.reason.split(':')[0])} {u.reason.split(':')[1]} · {u.layer}{' '}
                {u.at && [u.at.x, u.at.y].join(', ')}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
