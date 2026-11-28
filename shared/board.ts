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
    { title: 'Ekstra pakke', text: 'Julemanden er generøs i dag. Få 2 bonuspoint!', effectType: 'points', amount: 2 },
    { title: 'Gløgg på hu', text: 'En varm kop gløgg giver energi. Ryk 3 felter frem!', effectType: 'move', amount: 3 },
    { title: 'Julepynt', text: 'Du hænger flotte kugler op. Få 1 bonuspoint!', effectType: 'points', amount: 1 },
    { title: 'Rensdyrlift', text: 'Rudolf giver dig et lift hele vejen. Ryk 7 felter frem!', effectType: 'move', amount: 7 },
  ],
  snestorm: [
    { title: 'Snebold', text: 'Du bliver ramt af en snebold midt på vejen. Ryk 3 felter tilbage.', effectType: 'move', amount: -3 },
    { title: 'Sne i skoen', text: 'Kolde fødder giver minuspoint. Mist 2 point.', effectType: 'points', amount: -2 },
    { title: 'Glemt gaverne', text: 'Gaverne er blevet glemt hjemme. Tilbage til start!', effectType: 'reset', amount: 0 },
    { title: 'Snestorm', text: 'Hele slæden blæser væk. Ryk 5 felter tilbage.', effectType: 'move', amount: -5 },
    { title: 'Glat is', text: 'Du glider på isen og må tilbage. Ryk 2 felter tilbage.', effectType: 'move', amount: -2 },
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
