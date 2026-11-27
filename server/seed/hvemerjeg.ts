import { maker, E, M, H, type D } from './util';

const q = maker('hvemerjeg');
const who = (d: D, subtype: string, answer: string, clues: string[]) =>
  q('clues', d, 'Hvem er jeg?', answer, { subtype, clues });

export const HVEMERJEG = [
  who(E, 'Sport', 'Cristiano Ronaldo', ['Jeg er født på Madeira i Portugal.', 'Jeg er professionel fodboldspiller og kendt for at råbe "SIUUU".', 'Jeg har spillet for Manchester United, Real Madrid og Juventus.']),
  who(E, 'Sport', 'Lionel Messi', ['Jeg er født i Rosario i 1987.', 'Jeg har vundet Ballon d\'Or flere gange end nogen anden.', 'Jeg vandt VM i 2022 med Argentina.']),
  who(M, 'Sport', 'Christian Eriksen', ['Jeg er født i Middelfart.', 'Jeg har spillet for Ajax, Tottenham og Inter.', 'Jeg faldt om med hjertestop under EM 2021 i Parken – og kom tilbage.']),
  who(M, 'Sport', 'Caroline Wozniacki', ['Jeg er født i Odense i 1990.', 'Jeg har været nummer 1 i verden i min sport.', 'Jeg vandt Australian Open i tennis i 2018.']),
  who(M, 'Sport', 'Jonas Vingegaard', ['Jeg har arbejdet på en fiskefabrik i Hanstholm.', 'Jeg kører for et hollandsk hold.', 'Jeg vandt Tour de France i 2022 og 2023.']),
  who(E, 'Sport', 'Usain Bolt', ['Jeg er fra Jamaica.', 'Min sejrsgestus hedder "To Di World".', 'Jeg har verdensrekorden på 100 meter: 9,58 sekunder.']),
  who(M, 'Sport', 'Viktor Axelsen', ['Jeg er født i Odense og bor i Dubai.', 'Jeg taler flydende kinesisk.', 'Jeg har vundet OL-guld i badminton to gange.']),
  who(H, 'Sport', 'Zlatan Ibrahimović', ['Jeg er opvokset i Rosengård i Malmö.', 'Jeg har tidligere gået til taekwondo – det ses på mine mål.', 'Jeg taler ofte om mig selv i tredje person.']),
  who(E, 'Musik', 'Justin Bieber', ['Jeg er fra Canada.', 'Jeg blev opdaget gennem YouTube-videoer, som min mor lagde op.', 'Mit gennembrud var sangen "Baby".']),
  who(E, 'Musik', 'Taylor Swift', ['Jeg startede som countrysanger.', 'Mine fans kalder sig "Swifties".', 'Min turné "The Eras Tour" er den mest indbringende nogensinde.']),
  who(M, 'Musik', 'Ed Sheeran', ['Jeg er fra England og har rødt hår.', 'Jeg bruger en loop-pedal på scenen.', 'Jeg sang "Shape of You".']),
  who(M, 'Musik', 'Rihanna', ['Jeg er født på Barbados.', 'Jeg har et makeup-mærke ved navn Fenty Beauty.', 'Jeg sang "Umbrella" – ella, ella, eh, eh, eh.']),
  who(M, 'Musik', 'Lukas Graham (Lukas Forchhammer)', ['Jeg er vokset op på Christiania.', 'Mit band har mit eget navn.', 'Min største hit handler om at være 7 år gammel.']),
  who(H, 'Musik', 'Kim Larsen', ['Jeg var lærer, før jeg blev musiker.', 'Jeg var med i Gasolin\'.', 'Jeg sang "Joanna" og "Om lidt er kaffen klar".']),
  who(E, 'Film', 'Leonardo DiCaprio', ['Jeg er skuespiller fra Los Angeles.', 'Jeg ventede i årevis på en Oscar og fik den for "The Revenant".', 'Jeg frøs ihjel i Atlanterhavet, selvom der måske var plads på døren.']),
  who(M, 'Film', 'Mads Mikkelsen', ['Jeg har været danser.', 'Jeg har spillet skurk i en James Bond-film og græd blod.', 'Jeg var med i "Druk" og "Pusher".']),
  who(E, 'Film', 'Dwayne Johnson', ['Jeg har været wrestler.', 'Mit kælenavn er en sten.', 'Jeg lagde stemme til Maui i "Vaiana".']),
  who(M, 'Film', 'Macaulay Culkin', ['Jeg blev verdensberømt som barn i 1990.', 'Jeg brugte en efterbarberingslotion og skreg.', 'Jeg spillede Kevin i "Alene hjemme".']),
  who(E, 'Gaming', 'PewDiePie (Felix Kjellberg)', ['Jeg er fra Sverige.', 'Jeg kæmpede mod T-Series om at være YouTubes største kanal.', 'Jeg siger "Brofist!".']),
  who(M, 'Gaming', 'Notch (Markus Persson)', ['Jeg er svensk programmør og går med hat.', 'Jeg solgte mit firma Mojang for 2,5 milliarder dollars.', 'Jeg lavede Minecraft.']),
  who(M, 'Gaming', 'Ninja (Tyler Blevins)', ['Jeg har blåt hår.', 'Jeg spillede Fortnite med Drake på Twitch i 2018.', 'Mit navn er en snigende japansk kriger.']),
  who(H, 'Gaming', 's1mple (Oleksandr Kostyliev)', ['Jeg er fra Kyiv.', 'Jeg er kendt for helt vanvittige AWP-skud.', 'Jeg vandt CS:GO Majoren i Stockholm 2021 med Natus Vincere.']),
  who(E, 'Internettet', 'MrBeast (Jimmy Donaldson)', ['Jeg er fra North Carolina.', 'Jeg har lavet en chokoladebar ved navn Feastables.', 'Jeg genskabte "Squid Game" i virkeligheden på YouTube.']),
  who(M, 'Internettet', 'Elon Musk', ['Jeg er født i Sydafrika.', 'Jeg købte Twitter og omdøbte det til X.', 'Jeg står bag Tesla og SpaceX.']),
  who(E, 'Kendte danskere', 'Dronning Margrethe II', ['Jeg designer kostumer og scenografi.', 'Jeg holdt nytårstale i over 50 år.', 'Jeg abdicerede den 14. januar 2024.']),
  who(M, 'Kendte danskere', 'Medina', ['Jeg er født i Aarhus.', 'Jeg sang "Kun for mig".', 'Mit kunstnernavn er det samme som en saudiarabisk by.']),
  who(H, 'Kendte danskere', 'Peter Schmeichel', ['Jeg er far til en anden landsholdsmålmand.', 'Jeg vandt Champions League med Manchester United i 1999.', 'Jeg stod i mål for Danmark, da vi vandt EM i 1992.']),
  who(M, 'Kendte danskere', 'H.C. Andersen', ['Jeg er født i Odense i 1805.', 'Jeg tog til København for at blive skuespiller.', 'Jeg skrev "Den grimme ælling".']),
];
