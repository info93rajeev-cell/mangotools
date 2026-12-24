import type { SiteLanguage } from '../site/siteStrings.ts';
import { At, BLUE, Card, GREEN, INK, Label, LINE, Tick } from './TourArt.tsx';
import { ART } from './tourStrings.ts';

const BRICK = '#b5532f';

function Phone({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width={78} height={140} rx={12} fill={INK} />
      <rect x={x + 5} y={y + 10} width={68} height={118} rx={5} fill="#e7f7ec" />
    </>
  );
}

export function SlipAndBackup({ lang }: { lang: SiteLanguage }) {
  return (
    <>
      <At s={0.6}>
        <Card x={26} y={58} w={112} h={150} />
        <Label x={82} y={80} text={ART.slip} lang={lang} size={12.5} bold middle />
        <rect x={38} y={90} width={88} height={48} rx={5} fill="#dfeafc" />
        <path d="M56 128 v-20 l26 -11 l26 11 v20 z" fill={BRICK} />
        {[152, 170, 188].map((y) => (
          <g key={y}>
            <rect x={38} y={y - 5} width={8} height={8} rx={2} fill={GREEN} />
            <rect x={52} y={y - 4} width={70} height={6} rx={3} fill="#cbd5e1" />
          </g>
        ))}
      </At>
      <At s={1.9} how="fade">
        <Phone x={176} y={62} />
      </At>
      <At s={2.2} how="growX">
        <path d="M144 132 h20 m-6 -6 l7 6 l-7 6" fill="none" stroke={BLUE} stroke-width={3} />
      </At>
      <At s={2.9} how="drop">
        <rect x={187} y={82} width={56} height={64} rx={6} fill="#fff" stroke={LINE} />
        <path d="M200 116 v-12 l15 -7 l15 7 v12 z" fill={BRICK} />
        <rect x={195} y={125} width={40} height={5} rx={2.5} fill="#cbd5e1" />
      </At>
      <At s={3.6}>
        <Tick x={232} y={164} />
      </At>
      <At s={4.6}>
        <Card x={276} y={74} w={100} h={118} />
        <path d="M326 92 v34 m-13 -12 l13 13 l13 -13" fill="none" stroke={BLUE} stroke-width={5} />
        <path d="M302 134 v12 h48 v-12" fill="none" stroke={BLUE} stroke-width={5} />
        <Label x={326} y={176} text={ART.backup} lang={lang} size={14} bold middle />
      </At>
    </>
  );
}
