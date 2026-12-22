import type { MemberInput } from './memberDraft.ts';
import type { SiteLanguage } from './site/siteStrings.ts';

function val(field: unknown, fallback: number): number {
  if (typeof field === 'object' && field !== null && 'value' in field) {
    const n = Number((field as { value: unknown }).value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return fallback;
}

function FootingSvg({ member }: { member: Extract<MemberInput, { memberType: 'footing' }> }) {
  const l = val(member.lengthMm, 2000);
  const w = val(member.widthMm, 1500);
  const d = val(member.depthMm, 400);
  const cover = val(member.clearCoverMm, 50);
  const dia = val(member.bottomMeshXBarDiameterMm, 12);
  const xs = [52, 74, 96, 118, 140];
  return (
    <>
      <rect
        x="40"
        y="34"
        width="120"
        height="58"
        rx="4"
        fill="#eff6ff"
        stroke="#1665f5"
        stroke-width="1.8"
      />
      <line x1="46" y1="80" x2="154" y2="80" stroke="#1e293b" stroke-width="2" />
      {xs.map((cx) => (
        <circle key={cx} cx={cx} cy="75" r="2.6" fill="#0f172a" />
      ))}
      <text x="100" y="22" text-anchor="middle" font-size="10" fill="currentColor">
        {l} × {w} mm
      </text>
      <text x="18" y="66" font-size="9.5" fill="currentColor">
        {d}
      </text>
      <text x="100" y="108" text-anchor="middle" font-size="9.5" fill="currentColor">
        Cover {cover} mm · Ø{dia} mesh
      </text>
    </>
  );
}

function ColumnSvg({ member }: { member: Extract<MemberInput, { memberType: 'column' }> }) {
  const b = val(member.widthMm, 300);
  const d = val(member.depthMm, 450);
  const cover = val(member.clearCoverMm, 40);
  const count = Math.min(12, Math.max(4, Math.round(val(member.mainBarCount, 8))));
  const mainDia = val(member.mainBarDiameterMm, 20);
  const boxH = d >= b ? 78 : 56;
  const boxW = d >= b ? 58 : 78;
  const x0 = 100 - boxW / 2;
  const y0 = 56 - boxH / 2;
  const pts: Array<[number, number]> = [
    [x0 + 9, y0 + 9],
    [x0 + boxW - 9, y0 + 9],
    [x0 + 9, y0 + boxH - 9],
    [x0 + boxW - 9, y0 + boxH - 9],
  ];
  if (count >= 6) pts.push([x0 + 9, y0 + boxH / 2], [x0 + boxW - 9, y0 + boxH / 2]);
  if (count >= 8) pts.push([x0 + boxW / 2, y0 + 9], [x0 + boxW / 2, y0 + boxH - 9]);

  return (
    <>
      <rect
        x={x0}
        y={y0}
        width={boxW}
        height={boxH}
        rx="3"
        fill="#eff6ff"
        stroke="#1665f5"
        stroke-width="1.8"
      />
      <rect
        x={x0 + 6}
        y={y0 + 6}
        width={boxW - 12}
        height={boxH - 12}
        rx="2"
        fill="none"
        stroke="#334155"
        stroke-width="1.2"
      />
      {pts.slice(0, count).map(([cx, cy], idx) => (
        <circle key={`${cx}-${cy}-${idx}`} cx={cx} cy={cy} r="3.2" fill="#0f172a" />
      ))}
      <text x="100" y="13" text-anchor="middle" font-size="10" fill="currentColor">
        {b} × {d} mm
      </text>
      <text x="100" y="110" text-anchor="middle" font-size="9.5" fill="currentColor">
        {count}–Ø{mainDia} · Cover {cover} mm
      </text>
    </>
  );
}

function BeamSvg({ member }: { member: Extract<MemberInput, { memberType: 'beam' }> }) {
  const b = val(member.widthMm, 230);
  const d = val(member.depthMm, 450);
  const cover = val(member.clearCoverMm, 30);
  const topN = Math.min(6, Math.max(1, Math.round(val(member.topBarCount, 2))));
  const botN = Math.min(6, Math.max(1, Math.round(val(member.bottomBarCount, 3))));
  const rowX = (n: number) =>
    Array.from({ length: n }, (_, i) => (n === 1 ? 100 : 79 + (42 * i) / (n - 1)));
  return (
    <>
      <rect
        x="70"
        y="20"
        width="60"
        height="74"
        rx="3"
        fill="#eff6ff"
        stroke="#1665f5"
        stroke-width="1.8"
      />
      <rect
        x="76"
        y="26"
        width="48"
        height="62"
        rx="2"
        fill="none"
        stroke="#334155"
        stroke-width="1.2"
      />
      {rowX(topN).map((cx) => (
        <circle key={`t-${cx}`} cx={cx} cy="30" r="2.8" fill="#0f172a" />
      ))}
      {rowX(botN).map((cx) => (
        <circle key={`b-${cx}`} cx={cx} cy="84" r="3" fill="#0f172a" />
      ))}
      <text x="100" y="13" text-anchor="middle" font-size="10" fill="currentColor">
        {b} mm
      </text>
      <text x="48" y="60" font-size="10" fill="currentColor">
        {d}
      </text>
      <text x="100" y="110" text-anchor="middle" font-size="9.5" fill="currentColor">
        Top {topN} / Bot {botN} · Cover {cover} mm
      </text>
    </>
  );
}

function SlabSvg({ member }: { member: Extract<MemberInput, { memberType: 'slab' }> }) {
  const thk = val(member.thicknessMm, 150);
  const cover = val(member.clearCoverMm, 20);
  const mainDia = val(member.mainBarDiameterMm, 10);
  const sp = val(member.mainBarSpacingMm, 150);
  return (
    <>
      <rect
        x="28"
        y="34"
        width="144"
        height="44"
        rx="3"
        fill="#eff6ff"
        stroke="#1665f5"
        stroke-width="1.8"
      />
      <line x1="34" y1="67" x2="166" y2="67" stroke="#0f172a" stroke-width="1.8" />
      {[46, 72, 98, 124, 150].map((cx) => (
        <circle key={cx} cx={cx} cy="62" r="2.4" fill="#334155" />
      ))}
      <text x="100" y="22" text-anchor="middle" font-size="10" fill="currentColor">
        T = {thk} mm · Cover {cover} mm
      </text>
      <text x="100" y="102" text-anchor="middle" font-size="9.5" fill="currentColor">
        Main Ø{mainDia} @ {sp} mm c/c
      </text>
    </>
  );
}

export function SectionSketchSvg({ member, lang }: { member: MemberInput; lang: SiteLanguage }) {
  const title =
    lang === 'hi' ? `${member.label} का सेक्शन चित्र` : `Section sketch for ${member.label}`;
  return (
    <svg viewBox="0 0 200 118" width="100%" role="img" aria-label={title}>
      {member.memberType === 'footing' && <FootingSvg member={member} />}
      {member.memberType === 'column' && <ColumnSvg member={member} />}
      {member.memberType === 'beam' && <BeamSvg member={member} />}
      {member.memberType === 'slab' && <SlabSvg member={member} />}
    </svg>
  );
}
