import { Icon } from '../../primitives/Icon.tsx';
import css from './cardIcon.module.css';

export type CardIconTone = 'solid' | 'blue' | 'green' | 'amber' | 'red';

/**
 * The square in front of a card title, as on the other civil calculators: filled blue with a white
 * outline icon. The tinted tones are for result tiles.
 */
export function CardIcon({ name, tone = 'solid' }: { name: string; tone?: CardIconTone }) {
  return (
    <span class={css.box} data-tone={tone} data-card-icon="" aria-hidden="true">
      <Icon name={name} />
    </span>
  );
}
