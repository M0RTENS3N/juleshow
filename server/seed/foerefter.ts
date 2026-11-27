import { maker } from './util';
import { SEED_SONGS } from './songs';
import type { Difficulty } from '../../shared/types';

const q = maker('foerefter');

// [sang-id, vist årstal]. Sværhedsgrad udregnes ud fra afstanden til det rigtige år.
const pairs: [string, number][] = [
  ['umbrella', 2005], ['mrbrightside', 2008], ['heyya', 2001], ['partyrock', 2013], ['gangnam', 2010],
  ['uptownfunk', 2016], ['shapeofyou', 2015], ['blindinglights', 2021], ['baby', 2012], ['wakawaka', 2011],
  ['igottafeeling', 2007], ['sevennation', 2006], ['wonderwall', 1998], ['bohemian', 1979], ['barbiegirl', 1995],
  ['wannabe', 1999], ['lastchristmas', 1987], ['alliwant', 1990], ['feliznavidad', 1975], ['rockinaround', 1965],
  ['santatellme', 2012], ['7years', 2013], ['titanium', 2010], ['wakemeup', 2015], ['thriftshop', 2014],
  ['shakeitoff', 2013], ['badguy', 2017], ['rickroll', 1990], ['iwantit', 2001], ['loseyourself', 2004],
  ['natteravn', 2012], ['crazyinlove', 2002], ['hipsdontlie', 2008], ['pokerface', 2010], ['vivalavida', 2006],
  ['teenspirit', 1993], ['dancingqueen', 1980], ['africa', 1979], ['fairytale', 1985], ['flowers', 2021],
  ['asitwas', 2020], ['levitating', 2018], ['despacito', 2018], ['happy', 2014], ['somebody', 2010],
  ['bandaid', 1985], ['jinglebellrock', 1960], ['onlyteardrops', 2011], ['boulevard', 2005], ['intheend', 2003],
  // Danske sange
  ['aicha', 2006], ['flyonwings', 1998], ['saturdaynight', 1997], ['witchdoctor', 2001], ['dansevise', 1970],
  ['moveyourfeet', 2000], ['natteravn', 2007], ['7years', 2017], ['barbiegirl', 1999], ['sleepingday', 1992],
  ['drunkmorning', 2010], ['bongosong', 2003],
  // MGP
  ['arabiensdroem', 2006], ['pigenermin', 2002], ['shakeshake', 2008], ['clichelove', 2012], ['dramaqueen', 2009],
  ['troposto', 2004], ['kunmin', 2011], ['higherground', 2015],
];

const diff = (d: number): Difficulty => (d >= 5 ? 'easy' : d >= 2 ? 'medium' : 'hard');

export const FOEREFTER = pairs.map(([songId, year]) => {
  const song = SEED_SONGS.find((s) => s.id === songId)!;
  if (!song) throw new Error('Ukendt sang i før/efter: ' + songId);
  const answer = song.year < year ? 'Før' : 'Efter';
  return q('beforeafter', diff(Math.abs(song.year - year)), `Er sangen udgivet før eller efter ${year}?`, answer, {
    songId,
    year,
    options: ['Før', 'Efter'],
    explanation: `"${song.title}" – ${song.artist} udkom i ${song.year}.`,
  });
});
