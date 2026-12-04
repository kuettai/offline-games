// Names for the v1.13.0 Codewords lists (Q8 Easy, Q9 Medium): countries, capitals and
// a few well-known places, each with a category clue. Our own text. Not shipped
// as a list: tools/codewords/build.js puts names in new grids and writes their clues
// into games/codewords/clues.js. One word each, letters only, 4-9 letters.
// APPEND-ONLY is not needed here (grids are stored whole), but keep clues short
// (<= 40 characters) and never put the name itself in its clue.
const ASEAN = 'Country in ASEAN';
module.exports = {
  // ASEAN members (the Philippines is 11 letters: too long for a 9 x 9 grid)
  BRUNEI: ASEAN, CAMBODIA: ASEAN, INDONESIA: ASEAN, LAOS: ASEAN, MALAYSIA: ASEAN,
  MYANMAR: ASEAN, SINGAPORE: ASEAN, THAILAND: ASEAN, VIETNAM: ASEAN,
  // ASEAN capitals
  HANOI: 'Capital of Vietnam', BANGKOK: 'Capital of Thailand', JAKARTA: 'Capital of Indonesia',
  MANILA: 'Capital of the Philippines', VIENTIANE: 'Capital of Laos',
  // Asia
  CHINA: 'Country in Asia', JAPAN: 'Country in Asia', INDIA: 'Country in Asia',
  KOREA: 'Country in Asia, split in two', NEPAL: 'Country of Mount Everest', BHUTAN: 'Himalayan kingdom',
  MONGOLIA: 'Country in Asia', PAKISTAN: 'Country in Asia', TAIWAN: 'Island in East Asia',
  TOKYO: 'Capital of Japan', SEOUL: 'Capital of South Korea', BEIJING: 'Capital of China',
  DHAKA: 'Capital of Bangladesh', KABUL: 'Capital of Afghanistan',
  // Middle East
  IRAN: 'Country in the Middle East', IRAQ: 'Country in the Middle East', JORDAN: 'Country in the Middle East',
  OMAN: 'Country in the Middle East', QATAR: 'Country in the Middle East', YEMEN: 'Country in the Middle East',
  ISRAEL: 'Country in the Middle East', LEBANON: 'Country in the Middle East', DUBAI: 'City in the Emirates',
  // Europe
  FRANCE: 'Country in Europe', SPAIN: 'Country in Europe', ITALY: 'Country in Europe',
  GREECE: 'Country in Europe', NORWAY: 'Country in Europe', SWEDEN: 'Country in Europe',
  FINLAND: 'Country in Europe', DENMARK: 'Country in Europe', POLAND: 'Country in Europe',
  AUSTRIA: 'Country in Europe', BELGIUM: 'Country in Europe', GERMANY: 'Country in Europe',
  IRELAND: 'Country in Europe', PORTUGAL: 'Country in Europe', ICELAND: 'Island country in Europe',
  HUNGARY: 'Country in Europe', ROMANIA: 'Country in Europe', CROATIA: 'Country in Europe',
  SCOTLAND: 'Part of the United Kingdom', WALES: 'Part of the United Kingdom', MALTA: 'Island country in Europe',
  PARIS: 'Capital of France', ROME: 'Capital of Italy', MADRID: 'Capital of Spain', LONDON: 'Capital of England',
  BERLIN: 'Capital of Germany', VIENNA: 'Capital of Austria', ATHENS: 'Capital of Greece',
  DUBLIN: 'Capital of Ireland', LISBON: 'Capital of Portugal', OSLO: 'Capital of Norway',
  MOSCOW: 'Capital of Russia', PRAGUE: 'Capital of the Czech Republic', WARSAW: 'Capital of Poland',
  // Africa
  EGYPT: 'Country in Africa', KENYA: 'Country in Africa', GHANA: 'Country in Africa',
  NIGERIA: 'Country in Africa', ETHIOPIA: 'Country in Africa', MOROCCO: 'Country in Africa',
  UGANDA: 'Country in Africa', ZAMBIA: 'Country in Africa', SUDAN: 'Country in Africa',
  CAIRO: 'Capital of Egypt', NAIROBI: 'Capital of Kenya',
  // Americas and Oceania
  CANADA: 'Country in North America', MEXICO: 'Country in North America', CUBA: 'Island country in the Caribbean',
  JAMAICA: 'Island country in the Caribbean', BRAZIL: 'Country in South America', PERU: 'Country in South America',
  CHILE: 'Country in South America', BOLIVIA: 'Country in South America', ECUADOR: 'Country in South America',
  COLOMBIA: 'Country in South America', URUGUAY: 'Country in South America', PANAMA: 'Country with a famous canal',
  LIMA: 'Capital of Peru', OTTAWA: 'Capital of Canada', HAVANA: 'Capital of Cuba', CANBERRA: 'Capital of Australia',
  FIJI: 'Island country in the Pacific', SAMOA: 'Island country in the Pacific', TONGA: 'Island country in the Pacific'
};
