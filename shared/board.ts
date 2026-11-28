import type { CardDef, CardKind, TeamId } from './types';

/** Holdfarver på brættet (samme som i resten af spillet) */
export const TEAM_HEX: Record<TeamId, string> = {
  red: '#e5484d', blue: '#3e7bfa', green: '#2fbf71', yellow: '#e9b824', purple: '#9b5de5', orange: '#ff8c42',
};

export type SquareType = 'start' | 'normal' | 'gave' | 'snestorm' | 'maal';

/** Felterne: hvert 10. felt er et julegave-felt, hvert 10. (8.) er et snestorm-felt */
export const squareType = (i: number, size: number): SquareType => {
  if (i <= 0) return 'start';
  if (i >= size - 1) return 'maal';
  if (i % 10 === 4) return 'gave';
  if (i % 10 === 8) return 'snestorm';
  return 'normal';
};

/** Navne på kortene. Skift dem her, hvis I vil have andre. */
export const CARD_KIND: Record<CardKind, { icon: string; name: string }> = {
  gave: { icon: '🎁', name: 'Julegave' },
  snestorm: { icon: '❄️', name: 'Snestorm' },
};

/** Kortstokkene – trækkes tilfældigt, når et hold lander på feltet */
export const CARD_DECK: Record<CardKind, CardDef[]> = {
  gave: [
    { title: 'Gavesæk', text: 'Nissen har glemt en pakke i din slæde. Ryk 5 felter frem!', effectType: 'move', amount: 5 },
    { title: 'Julegløgg', text: 'En varm kop gløgg til holdet! Tag en tår – eller en vandtår, helt valgfrit. Ryk 3 felter frem.', effectType: 'move', amount: 3 },
    { title: 'Ekstra pakke', text: 'Julemanden er generøs i dag. Få 2 bonuspoint!', effectType: 'points', amount: 2 },
    { title: 'Pynte-pris', text: 'Du har hængt flest julekugler op på træet. Få 1 bonuspoint!', effectType: 'points', amount: 1 },
    { title: 'Rensdyrlift', text: 'Rudolf giver dig et lift hele vejen. Ryk 7 felter frem!', effectType: 'move', amount: 7 },
    { title: 'Sokken med penge', text: 'Din bedste ven har lagt en sok med penge i din pakke. Ryk 4 felter frem. Skål for julen – med det, du har i glasset!', effectType: 'move', amount: 4 },
  ],
  snestorm: [
    { title: 'Snebold', text: 'En snebold rammer dig lige i næsen! Ryk 3 felter tilbage.', effectType: 'move', amount: -3 },
    { title: 'Sne i skoen', text: 'Kolde fødder giver minuspoint. Mist 2 point.', effectType: 'points', amount: -2 },
    { title: 'Glemt gaverne', text: 'Gaverne er glemt hjemme i bilen. Tilbage til start!', effectType: 'reset', amount: 0 },
    { title: 'Snemanden vælter', text: 'Snemanden vælter over din slæde. Ryk 5 felter tilbage – og tag en tår vand som trøst.', effectType: 'move', amount: -5 },
    { title: 'Glat is', text: 'Du glider rundt på isen og må tilbage. Ryk 2 felter tilbage.', effectType: 'move', amount: -2 },
    { title: 'Snapsen er væk', text: 'Snapsen er løbet tør. Tag en tår vand i stedet – eller mist 1 point.', effectType: 'points', amount: -1 },
  ],
};

export const cardEffectLabel = (c: Pick<CardDef, 'effectType' | 'amount'>) =>
  c.effectType === 'move' ? `${c.amount > 0 ? '+' : ''}${c.amount} felter`
    : c.effectType === 'points' ? `${c.amount > 0 ? '+' : ''}${c.amount} point`
      : 'Tilbage til start';

/** Antal kolonner: fuld tavle 10 pr. række, lille bane i to rækker (snake) */
export const boardCols = (size: number, full: boolean) => (full ? 10 : Math.ceil(size / 2));

/** Placering i gitteret – række gående i slange (venstre→højre, højre→venstre) */
export const boardCell = (i: number, cols: number) => {
  const row = Math.floor(i / cols);
  const c = i % cols;
  return { row, col: row % 2 === 0 ? c : cols - 1 - c };
};

/** Ringen: 12 felter bred. Højden vokser med antal felter. */
export const RING_COLS = 12;
export const ringRows = (size: number) => Math.max(3, Math.ceil(size / 2) - RING_COLS + 2);

/** Felterne rundt langs ydersiden med uret, startende øverst til venstre */
export function ringCells(size: number): { row: number; col: number }[] {
  const C = RING_COLS;
  const R = ringRows(size);
  const cells: { row: number; col: number }[] = [];
  for (let c = 0; c < C; c++) cells.push({ row: 0, col: c });
  for (let r = 1; r < R; r++) cells.push({ row: r, col: C - 1 });
  for (let c = C - 2; c >= 0; c--) cells.push({ row: R - 1, col: c });
  for (let r = R - 2; r >= 1; r--) cells.push({ row: r, col: 0 });
  return cells.slice(0, size);
}
