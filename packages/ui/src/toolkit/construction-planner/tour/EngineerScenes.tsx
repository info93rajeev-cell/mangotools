import type { SiteLanguage } from '../site/siteStrings.ts';
import { COLUMNS, PlanSheet } from './PlanSheet.tsx';
import { SlipAndBackup } from './SlipScene.tsx';
import {
  AMBER,
  At,
  BLUE,
  Card,
  Finger,
  Flat,
  GREEN,
  INK,
  Label,
  LINE,
  Pill,
  Screen,
  Tick,
  Wall,
} from './TourArt.tsx';
import { ART } from './tourStrings.ts';

interface SceneProps {
  lang: SiteLanguage;
}
const tabs = ART.engineerTabs;

function UploadScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={1} lang={lang}>
      <rect
        x={22}
        y={52}
        width={356}
        height={176}
        rx={9}
        fill="#eff6ff"
        stroke={BLUE}
        stroke-dasharray="7 5"
      />
      <Pill x={40} y={66} w={124} text={ART.addDrawing} lang={lang} />
      {['S-01', 'S-02', 'A-01'].map((name, i) => (
        <At key={name} s={1.7 + i * 0.7} how="drop">
          <rect
            x={56 + i * 104}
            y={108}
            width={80}
            height={100}
            rx={5}
            fill="#fff"
            stroke="#8391a7"
          />
          <rect x={56 + i * 104} y={108} width={80} height={20} rx={5} fill="#b91c1c" />
          <Label
            x={96 + i * 104}
            y={122}
            text="PDF"
            lang={lang}
            size={11}
            color="#fff"
            bold
            middle
          />
          <path
            d={`M${72 + i * 104} 142 h48 v34 h-48 z m24 0 v34 m-24 -17 h48`}
            fill="none"
            stroke="#475569"
          />
          <Label x={96 + i * 104} y={198} text={name} lang={lang} size={13} bold middle />
        </At>
      ))}
      {[0, 1, 2].map((i) => (
        <At key={i} s={4.4 + i * 0.35}>
          <Tick x={136 + i * 104} y={108} />
        </At>
      ))}
      <Finger
        path={[
          [107, 27, 0.4],
          [102, 78, 1.2],
        ]}
      />
    </Screen>
  );
}

function ReadScene({ lang }: SceneProps) {
  const rows = [
    ['C1', '230 × 300'],
    ['C2', '230 × 380'],
    ['F1', '1200 × 1200'],
  ];
  return (
    <Screen tabs={tabs} active={1} lang={lang}>
      <Pill x={22} y={48} w={88} text={ART.findParts} lang={lang} />
      <Pill x={118} y={48} w={88} text={ART.readSizes} lang={lang} fill={INK} />
      <PlanSheet x={22} y={78} />
      {COLUMNS.map(([i, j], n) => (
        <At key={`${i}-${j}`} s={1.4 + n * 0.12}>
          <rect
            x={46 + i * 50}
            y={95 + j * 48}
            width={20}
            height={22}
            rx={4}
            fill={AMBER}
            fill-opacity={0.35}
            stroke="#c2410c"
            stroke-width={1.6}
          />
        </At>
      ))}
      <At s={3.6} how="fade">
        <Card x={206} y={78} w={172} h={150} />
      </At>
      {rows.map(([mark, size], i) => (
        <g key={mark}>
          <At s={3.9 + i * 0.5} how="drop">
            <Label x={220} y={108 + i * 42} text={mark} lang={lang} size={14} bold />
            <Label x={252} y={108 + i * 42} text={size} lang={lang} size={13} />
            <line x1={216} y1={121 + i * 42} x2={368} y2={121 + i * 42} stroke={LINE} />
          </At>
          <At s={5.5 + i * 0.3}>
            <Tick x={358} y={104 + i * 42} />
          </At>
        </g>
      ))}
      <Finger
        path={[
          [66, 59, 0.8],
          [162, 59, 3.1],
        ]}
      />
    </Screen>
  );
}

const AT: [number, number] = [262, 128];

function Frame() {
  return (
    <>
      {COLUMNS.map(([i, j], n) => (
        <At key={`${i}-${j}`} s={3 + n * 0.1} how="growY">
          <Wall from={[i * 42, j * 42]} to={[i * 42 + 6, j * 42]} h={58} at={AT} fill="#94a3b8" />
        </At>
      ))}
      <At s={4.3} how="drop">
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Wall from={[0, i * 42]} to={[90, i * 42]} h={7} z={54} at={AT} fill="#64748b" />
            <Wall from={[i * 42, 0]} to={[i * 42, 88]} h={7} z={54} at={AT} fill="#7c8aa0" />
          </g>
        ))}
      </At>
    </>
  );
}

function PlaceScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={1} lang={lang}>
      <Card x={22} y={52} w={128} h={176} />
      <At s={0.7} how="fade">
        <Label x={34} y={76} text="1 – 2 = 3500" lang={lang} size={12.5} />
        <Label x={34} y={96} text="A – B = 4000" lang={lang} size={12.5} />
      </At>
      <rect x={32} y={112} width={108} height={24} rx={5} fill="#fff" stroke="#8391a7" />
      <At s={1.4} how="fade">
        <Label x={39} y={128} text={ART.height} lang={lang} size={12} bold />
      </At>
      <Pill x={32} y={150} w={108} text={ART.confirm} lang={lang} fill={AMBER} color={INK} />
      <Flat x={-20} y={-20} dx={134} dy={132} at={AT} fill="#d8e7c8" />
      <At s={5.5} how="growY">
        <Wall from={[0, 0]} to={[84, 0]} h={50} at={AT} fill="#b5532f" />
        <Wall from={[0, 0]} to={[0, 84]} h={50} at={AT} fill="#c4633d" />
      </At>
      <Frame />
      <Finger
        path={[
          [86, 124, 1.2],
          [86, 161, 2.4],
        ]}
      />
    </Screen>
  );
}

function BarsScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={2} lang={lang}>
      <Card x={22} y={52} w={172} h={176} />
      <rect x={58} y={68} width={100} height={118} fill="#d6d9dc" stroke={INK} />
      <At s={1} how="fade">
        <rect
          x={70}
          y={80}
          width={76}
          height={94}
          rx={7}
          fill="none"
          stroke={BLUE}
          stroke-width={3}
        />
      </At>
      {[
        [80, 90],
        [136, 90],
        [80, 164],
        [108, 164],
        [136, 164],
      ].map(([x, y], i) => (
        <At key={`${x}-${y}`} s={1.6 + i * 0.22}>
          <circle cx={x} cy={y} r={6} fill="#b91c1c" stroke="#fff" />
        </At>
      ))}
      <At s={2.9}>
        <Label x={108} y={211} text={ART.cover} lang={lang} size={13} bold middle />
      </At>
      <Card x={206} y={52} w={172} h={176} />
      <Label x={292} y={76} text={ART.barList} lang={lang} size={13} bold middle />
      {['B1 · 2–12 · 3.94 m', 'B1 · 2–16 · 4.10 m', 'B1 · 8 @ 150'].map((row, i) => (
        <At key={row} s={3.4 + i * 0.5} how="drop">
          <rect x={216} y={88 + i * 30} width={152} height={24} rx={5} fill="#f4f7fb" />
          <Label x={224} y={104 + i * 30} text={row} lang={lang} size={12} />
        </At>
      ))}
      <At s={5.2}>
        <Pill x={226} y={192} w={132} text={ART.revision} lang={lang} fill={GREEN} />
      </At>
      <Finger
        path={[
          [169, 27, 0.4],
          [292, 203, 5.8],
        ]}
      />
    </Screen>
  );
}

const SITE: [number, number] = [118, 112];

function SiteScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={5} lang={lang}>
      <Flat x={-16} y={-16} dx={114} dy={118} at={SITE} fill="#d8e7c8" />
      <Wall from={[0, 0]} to={[80, 0]} h={52} at={SITE} fill="#fff" />
      <Wall from={[0, 0]} to={[0, 86]} h={52} at={SITE} fill="#b5532f" />
      <At s={2.9} how="growY">
        <Wall from={[0, 0]} to={[80, 0]} h={52} at={SITE} fill="#b5532f" />
      </At>
      <Card x={232} y={52} w={146} h={176} />
      <At s={1.2} how="fade">
        <Label x={246} y={78} text={ART.brick} lang={lang} size={15} bold />
      </At>
      <At s={1.5}>
        <Pill x={246} y={92} w={118} text={ART.record} lang={lang} fill={AMBER} color={INK} />
      </At>
      <At s={3.1}>
        <Tick x={356} y={74} />
      </At>
      <At s={4.2} how="fade">
        <Label x={246} y={148} text={ART.plaster} lang={lang} size={15} bold />
      </At>
      <At s={4.9} how="shake">
        <rect x={240} y={160} width={130} height={54} rx={7} fill="#fef2f2" stroke="#b91c1c" />
        <Label
          x={305}
          y={191}
          text={ART.pipeFirst}
          lang={lang}
          size={10.5}
          color="#b91c1c"
          bold
          middle
        />
      </At>
      <Finger
        path={[
          [152, 104, 0.8],
          [305, 103, 2.4],
          [305, 145, 4.6],
        ]}
      />
    </Screen>
  );
}

function ReportScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={4} lang={lang}>
      <SlipAndBackup lang={lang} />
      <Finger
        path={[
          [292, 27, 0.4],
          [82, 80, 1.5],
          [326, 120, 5.4],
        ]}
      />
    </Screen>
  );
}

export const ENGINEER_SCENES = [
  UploadScene,
  ReadScene,
  PlaceScene,
  BarsScene,
  SiteScene,
  ReportScene,
] as const;
