import type { SiteLanguage } from '../site/siteStrings.ts';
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
const tabs = ART.ownerTabs;

function PlanScene({ lang }: SceneProps) {
  const fields = [
    [ART.area, '35 × 39 ft'],
    [ART.floors, 'G+1'],
    [ART.startDate, '05-01-2027'],
  ] as const;
  const rows = [
    [ART.foundation, 0, 46, '#b5532f'],
    [ART.structure, 40, 62, BLUE],
    [ART.walls, 88, 54, AMBER],
    [ART.finishing, 126, 48, GREEN],
  ] as const;
  return (
    <Screen tabs={tabs} active={0} lang={lang}>
      <Card x={22} y={52} w={130} h={176} />
      {fields.map(([label, value], i) => (
        <g key={value}>
          <Label x={32} y={70 + i * 42} text={label} lang={lang} size={10} color="#475569" />
          <rect
            x={32}
            y={75 + i * 42}
            width={110}
            height={20}
            rx={5}
            fill="#fff"
            stroke="#8391a7"
          />
          <At s={0.7 + i * 0.7} how="fade">
            <Label x={39} y={89 + i * 42} text={value} lang={lang} bold />
          </At>
        </g>
      ))}
      <Pill x={32} y={198} w={110} text={ART.makePlan} lang={lang} fill={AMBER} color={INK} />
      <Card x={164} y={52} w={214} h={176} />
      {rows.map(([label, x, w, fill], i) => (
        <g key={fill}>
          <At s={3.5 + i * 0.5} how="fade">
            <Label x={174} y={77 + i * 40} text={label} lang={lang} size={10} />
          </At>
          <At s={3.6 + i * 0.5} how="growX">
            <rect x={174 + x} y={83 + i * 40} width={w} height={13} rx={6} fill={fill} />
          </At>
        </g>
      ))}
      <Finger
        path={[
          [90, 86, 0.6],
          [90, 128, 1.3],
          [90, 170, 2],
          [90, 210, 3],
        ]}
      />
    </Screen>
  );
}

function TodayScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={0} lang={lang}>
      <At s={0.5}>
        <Card x={22} y={52} w={356} h={84} />
        <Label x={36} y={74} text={ART.todayWork} lang={lang} size={11} color="#475569" />
        <Label x={36} y={96} text={ART.foundation} lang={lang} size={17} bold />
        <rect x={36} y={110} width={328} height={11} rx={5.5} fill="#e2e8f0" />
      </At>
      <At s={1.3} how="growX">
        <rect x={36} y={110} width={213} height={11} rx={5.5} fill={GREEN} />
      </At>
      <At s={1.9}>
        <Label x={336} y={96} text="65%" lang={lang} size={15} color={GREEN} bold />
      </At>
      <At s={2.9} how="drop">
        <Card x={22} y={148} w={172} h={72} />
        <rect x={36} y={164} width={6} height={40} rx={3} fill={BLUE} />
        <Label x={52} y={189} text={ART.nextWork} lang={lang} size={13} bold />
      </At>
      <At s={4.2} how="shake">
        <rect x={206} y={148} width={172} height={72} rx={9} fill="#fff7ed" stroke={AMBER} />
        <path d="M228 170 l11 20 h-22 z" fill={AMBER} />
        <Label x={247} y={189} text={ART.lowCement} lang={lang} size={13} color="#92400e" bold />
      </At>
      <Finger path={[[40, 27, 0.5]]} />
    </Screen>
  );
}

function WorkScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={1} lang={lang}>
      <Card x={22} y={52} w={170} h={176} />
      <Label x={36} y={76} text={ART.foundation} lang={lang} size={15} bold />
      {[ART.checkDepth, ART.checkBars].map((text, i) => (
        <g key={text.en}>
          <rect x={36} y={92 + i * 38} width={18} height={18} rx={4} fill="#fff" stroke="#8391a7" />
          <Label x={64} y={106 + i * 38} text={text} lang={lang} size={12.5} />
          <At s={1.5 + i * 1.1}>
            <Tick x={45} y={101 + i * 38} />
          </At>
        </g>
      ))}
      <At s={3.4}>
        <Pill x={36} y={184} w={142} text={ART.record} lang={lang} fill={GREEN} />
      </At>
      <At s={4.4} how="shake">
        <rect x={206} y={52} width={172} height={176} rx={9} fill="#fef2f2" stroke="#b91c1c" />
        <rect x={273} y={98} width={38} height={31} rx={6} fill="#b91c1c" />
        <path d="M281 98 v-9 a11 11 0 0 1 22 0 v9" fill="none" stroke="#b91c1c" stroke-width={5} />
        <Label x={292} y={160} text={ART.removeProps} lang={lang} size={13} bold middle />
        <Label
          x={292}
          y={182}
          text={ART.waitDays}
          lang={lang}
          size={14}
          color="#b91c1c"
          bold
          middle
        />
      </At>
      <Finger
        path={[
          [92, 27, 0.4],
          [45, 101, 1.4],
          [45, 139, 2.5],
        ]}
      />
    </Screen>
  );
}

function RecordScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={2} lang={lang}>
      <Card x={22} y={52} w={112} h={176} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={42} cy={82 + i * 50} r={10} fill="#cfdcf3" />
          <circle cx={42} cy={79 + i * 50} r={4} fill={INK} />
          <path d={`M35 ${89 + i * 50} a7 6 0 0 1 14 0 z`} fill={INK} />
          <rect x={62} y={71 + i * 50} width={62} height={22} rx={7} fill="#fff" stroke={LINE} />
          <At s={1 + i * 0.7}>
            <Pill
              x={62}
              y={71 + i * 50}
              w={62}
              text={i === 2 ? ART.halfDay : ART.fullDay}
              lang={lang}
              fill={i === 2 ? '#c2410c' : GREEN}
            />
          </At>
        </g>
      ))}
      <Card x={144} y={52} w={112} h={176} />
      <Label x={200} y={76} text={ART.cement} lang={lang} size={13} bold middle />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <At key={i} s={3.2 + i * 0.16} how="drop">
          <rect
            x={160 + (i % 3) * 28}
            y={166 - Math.floor(i / 3) * 26}
            width={25}
            height={22}
            rx={5}
            fill="#94a3b8"
            stroke="#fff"
          />
        </At>
      ))}
      <At s={4.2}>
        <Label x={200} y={211} text={ART.bags} lang={lang} size={13} bold middle />
      </At>
      <Card x={266} y={52} w={112} h={176} />
      <Label x={322} y={76} text={ART.toPay} lang={lang} size={12} color="#475569" middle />
      <At s={5}>
        <circle cx={322} cy={122} r={27} fill={AMBER} stroke="#92400e" />
        <Label x={322} y={132} text="₹" lang={lang} size={28} bold middle />
      </At>
      <At s={5.6}>
        <Label x={322} y={185} text="₹3,000" lang={lang} size={18} bold middle />
      </At>
      <Finger
        path={[
          [92, 82, 0.9],
          [92, 132, 1.6],
          [92, 182, 2.3],
        ]}
      />
    </Screen>
  );
}

const AT: [number, number] = [205, 112];
const BRICK = '#b5532f';
const PLASTER = '#b9bdc0';
const PAINT = '#f3e3bd';

function RoomWalls({ fill, h = 52 }: { fill: string; h?: number }) {
  return (
    <>
      <Wall from={[0, 0]} to={[84, 0]} h={h} at={AT} fill={fill} />
      <Wall from={[0, 0]} to={[0, 90]} h={h} at={AT} fill={fill} />
    </>
  );
}

function HouseScene({ lang }: SceneProps) {
  const stages = [
    [ART.brick, BRICK, 1.2],
    [ART.plaster, PLASTER, 3],
    [ART.paint, PAINT, 4.8],
  ] as const;
  return (
    <Screen tabs={tabs} active={5} lang={lang}>
      <Flat x={-22} y={-22} dx={150} dy={155} at={AT} fill="#d8e7c8" />
      <Flat x={0} y={0} dx={84} dy={90} at={AT} fill="#e7e2d8" />
      <At s={1.2} how="growY">
        <RoomWalls fill={BRICK} />
      </At>
      <At s={3} how="fade">
        <RoomWalls fill={PLASTER} />
      </At>
      <At s={4.8} how="fade">
        <RoomWalls fill={PAINT} />
      </At>
      <At s={5.6} how="pop">
        <Wall from={[30, 0]} to={[56, 0]} h={24} z={16} at={AT} fill="#9ed3f5" />
        <Wall from={[0, 34]} to={[0, 58]} h={38} at={AT} fill="#7a4522" />
      </At>
      <At s={1.7} how="fade">
        <Wall from={[84, 0]} to={[84, 90]} h={11} at={AT} fill="#d9d2c3" />
        <Wall from={[0, 90]} to={[84, 90]} h={11} at={AT} fill="#d9d2c3" />
      </At>
      {stages.map(([text, fill, s], i) => (
        <At key={fill} s={s}>
          <rect x={24} y={62 + i * 32} width={16} height={16} rx={4} fill={fill} stroke={INK} />
          <Label x={48} y={75 + i * 32} text={text} lang={lang} size={13} bold />
        </At>
      ))}
      <Finger path={[[298, 27, 0.6]]} />
    </Screen>
  );
}

function ShareScene({ lang }: SceneProps) {
  return (
    <Screen tabs={tabs} active={5} lang={lang}>
      <SlipAndBackup lang={lang} />
      <Finger
        path={[
          [82, 80, 1.4],
          [326, 120, 5.4],
        ]}
      />
    </Screen>
  );
}

export const OWNER_SCENES = [
  PlanScene,
  TodayScene,
  WorkScene,
  RecordScene,
  HouseScene,
  ShareScene,
] as const;
