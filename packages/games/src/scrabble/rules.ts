import {
  createScrabbleBag,
  drawScrabbleTiles,
  ENGLISH_WORD_SET,
  WORDLE_WORD_SET,
  type Game,
  type Rng,
  type ScrabbleTile,
} from '@ngl/engines';
import { buildScoreResult } from '../shared/scoreResult';

export const SCRABBLE_BOARD_SIZE = 15;
export const SCRABBLE_RACK_SIZE = 7;
export const SCRABBLE_BINGO_BONUS = 50;

export type ScrabbleBonus = 'TW' | 'DW' | 'TL' | 'DL' | 'CENTER';

const BONUS_ROWS: readonly string[] = [
  'TW .  .  DL .  .  .  TW .  .  .  DL .  .  TW',
  '.  DW .  .  .  TL .  .  .  TL .  .  .  DW . ',
  '.  .  DW .  .  .  DL .  DL .  .  .  DW .  . ',
  'DL .  .  DW .  .  .  DL .  .  .  DW .  .  DL',
  '.  .  .  .  DW .  .  .  .  .  DW .  .  .  . ',
  '.  TL .  .  .  TL .  .  .  TL .  .  .  TL . ',
  '.  .  DL .  .  .  DL .  DL .  .  .  DL .  . ',
  'TW .  .  DL .  .  .  CT .  .  .  DL .  .  TW',
  '.  .  DL .  .  .  DL .  DL .  .  .  DL .  . ',
  '.  TL .  .  .  TL .  .  .  TL .  .  .  TL . ',
  '.  .  .  .  DW .  .  .  .  .  DW .  .  .  . ',
  'DL .  .  DW .  .  .  DL .  .  .  DW .  .  DL',
  '.  .  DW .  .  .  DL .  DL .  .  .  DW .  . ',
  '.  DW .  .  .  TL .  .  .  TL .  .  .  DW . ',
  'TW .  .  DL .  .  .  TW .  .  .  DL .  .  TW',
];

function parseBonusToken(tok: string): ScrabbleBonus | null {
  switch (tok) {
    case 'TW':
      return 'TW';
    case 'DW':
      return 'DW';
    case 'TL':
      return 'TL';
    case 'DL':
      return 'DL';
    case 'CT':
      return 'CENTER';
    default:
      return null;
  }
}

export const SCRABBLE_BOARD_BONUSES: readonly (readonly (ScrabbleBonus | null)[])[] = BONUS_ROWS.map(
  (row) => row.trim().split(/\s+/).map(parseBonusToken)
);

/**
 * Curated official 2-letter Scrabble words and 500+ everyday 3- and 4-letter English words
 * (including plurals, verb forms, and high-value Q/Z/X/J/K/V/Y plays).
 */
export const SCRABBLE_CURATED_WORDS: readonly string[] = [
  // Official 2-letter words (107)
  'AA', 'AB', 'AD', 'AE', 'AG', 'AH', 'AI', 'AL', 'AM', 'AN', 'AR', 'AS', 'AT', 'AW', 'AX', 'AY',
  'BA', 'BE', 'BI', 'BO', 'BY',
  'DA', 'DE', 'DO',
  'ED', 'EF', 'EH', 'EL', 'EM', 'EN', 'ER', 'ES', 'ET', 'EX',
  'FA', 'FE',
  'GI', 'GO',
  'HA', 'HE', 'HI', 'HM', 'HO',
  'ID', 'IF', 'IN', 'IS', 'IT',
  'JO',
  'KA', 'KI',
  'LA', 'LI', 'LO',
  'MA', 'ME', 'MI', 'MM', 'MO', 'MU', 'MY',
  'NA', 'NE', 'NO', 'NU',
  'OD', 'OE', 'OF', 'OH', 'OI', 'OK', 'OM', 'ON', 'OP', 'OR', 'OS', 'OW', 'OX', 'OY',
  'PA', 'PE', 'PI', 'PO',
  'QI',
  'RE',
  'SH', 'SI', 'SO',
  'TA', 'TI', 'TO',
  'UH', 'UM', 'UN', 'UP', 'US', 'UT',
  'WE', 'WO',
  'XI', 'XU',
  'YA', 'YE', 'YO',
  'ZA',
  // Common 3-letter words & valid Scrabble staples (250+)
  'AAH', 'AAL', 'AAS', 'ABA', 'ABS', 'ABY', 'ADS', 'ADO', 'AFT', 'AGA', 'AGS', 'AHA', 'AHI', 'AHS',
  'AIL', 'AIS', 'AIT', 'ALA', 'ALB', 'ALE', 'ALP', 'ALS', 'ALT', 'AMA', 'AMI', 'AMP', 'AMS', 'ANA',
  'ANE', 'ANI', 'ANT', 'ANY', 'APO', 'APP', 'APT', 'ARB', 'ARF', 'ARK', 'ARS', 'AVA', 'AVE', 'AVO',
  'AWA', 'AWL', 'AWN', 'AYS', 'AZO', 'BAA', 'BAH', 'BAL', 'BAM', 'BAP', 'BAS', 'BEL', 'BEN', 'BES',
  'BEY', 'BIB', 'BIO', 'BIS', 'BOA', 'BOB', 'BOD', 'BOG', 'BOO', 'BOP', 'BOS', 'BOT', 'BRA', 'BRO',
  'BRR', 'BUB', 'BUR', 'BYE', 'BYS', 'CAD', 'CAM', 'CAW', 'CAY', 'CEE', 'CEL', 'CEP', 'CHI', 'CIG',
  'CIS', 'COL', 'CON', 'COO', 'COR', 'COS', 'COX', 'COY', 'COZ', 'CRU', 'CUE', 'CUM', 'CUR', 'CWM',
  'DAB', 'DAG', 'DAH', 'DAK', 'DAL', 'DAN', 'DAP', 'DAW', 'DEB', 'DEE', 'DEF', 'DEL', 'DEV', 'DEX',
  'DEY', 'DIB', 'DIE', 'DIF', 'DIN', 'DIS', 'DIT', 'DOE', 'DOL', 'DOM', 'DON', 'DOR', 'DOS', 'DOW',
  'DUG', 'DUH', 'DUI', 'DUN', 'DUP', 'DYE', 'EAR', 'EAU', 'ECO', 'ECU', 'EDH', 'EDS', 'EEK', 'EEL',
  'EFF', 'EFS', 'EFT', 'EKE', 'ELD', 'ELF', 'ELS', 'EME', 'EMS', 'EMU', 'ENG', 'ENS', 'EON', 'ERG',
  'ERN', 'ERR', 'ERS', 'ESS', 'ETA', 'ETH', 'EWE', 'EYE', 'FAB', 'FAD', 'FAG', 'FAN', 'FAR', 'FAS',
  'FAX', 'FAY', 'FES', 'FET', 'FEU', 'FEY', 'FEZ', 'FIB', 'FID', 'FIE', 'FIL', 'FIZ', 'FLU', 'FLY',
  'FOB', 'FOE', 'FOH', 'FON', 'FOP', 'FOR', 'FOU', 'FOX', 'FOY', 'FRO', 'FRY', 'FUB', 'FUD', 'FUG',
  'FUN', 'FUR', 'GAB', 'GAD', 'GAE', 'GAG', 'GAL', 'GAM', 'GAN', 'GAP', 'GAR', 'GAS', 'GAT', 'GAY',
  'GED', 'GEE', 'GEL', 'GEM', 'GEN', 'GET', 'GEY', 'GHI', 'GIB', 'GID', 'GIE', 'GIG', 'GIN', 'GIP',
  'GIT', 'GNU', 'GOA', 'GOB', 'GOD', 'GOO', 'GOR', 'GOS', 'GOT', 'GOX', 'GOY', 'GUL', 'GUM', 'GUN',
  'GUT', 'GUV', 'GUY', 'GYM', 'GYP', 'HAD', 'HAE', 'HAG', 'HAH', 'HAJ', 'HAM', 'HAO', 'HAP', 'HAS',
  'HAT', 'HAW', 'HAY', 'HEH', 'HEM', 'HEN', 'HEP', 'HER', 'HES', 'HET', 'HEW', 'HEX', 'HEY', 'HIC',
  'HID', 'HIE', 'HIM', 'HIN', 'HIP', 'HIS', 'HIT', 'HMM', 'HOB', 'HOD', 'HOE', 'HOG', 'HON', 'HOP',
  'HOT', 'HOW', 'HOY', 'HUB', 'HUE', 'HUG', 'HUH', 'HUM', 'HUN', 'HUP', 'HUT', 'HYP', 'ICE', 'ICH',
  'ICK', 'ICY', 'IDS', 'IFF', 'IFS', 'IGG', 'ILK', 'ILL', 'IMP', 'INK', 'INN', 'INS', 'ION', 'IRE',
  'IRK', 'ISM', 'ITS', 'IVY', 'JAB', 'JAG', 'JAM', 'JAR', 'JAW', 'JAY', 'JEE', 'JET', 'JEU', 'JEW',
  'JIB', 'JIG', 'JIN', 'JOB', 'JOE', 'JOG', 'JOT', 'JOW', 'JOY', 'JUG', 'JUN', 'JUS', 'JUT', 'KAB',
  'KAE', 'KAF', 'KAS', 'KAT', 'KAY', 'KEA', 'KEF', 'KEG', 'KEN', 'KEP', 'KEX', 'KEY', 'KHI', 'KID',
  'KIF', 'KIN', 'KIP', 'KIR', 'KIS', 'KIT', 'KOA', 'KOB', 'KOI', 'KOP', 'KOR', 'KOS', 'KUE', 'KYE',
  'LAB', 'LAC', 'LAD', 'LAG', 'LAM', 'LAP', 'LAR', 'LAS', 'LAT', 'LAV', 'LAW', 'LAX', 'LAY', 'LEA',
  'LED', 'LEE', 'LEG', 'LEI', 'LEK', 'LET', 'LEU', 'LEV', 'LEX', 'LEY', 'LEZ', 'LIB', 'LID', 'LIE',
  'LIN', 'LIP', 'LIS', 'LIT', 'LOB', 'LOG', 'LOO', 'LOP', 'LOT', 'LOW', 'LOX', 'LUG', 'LUM', 'LUV',
  'LUX', 'LYE', 'MAC', 'MAD', 'MAE', 'MAG', 'MAN', 'MAP', 'MAR', 'MAS', 'MAT', 'MAW', 'MAX', 'MAY',
  'MED', 'MEG', 'MEL', 'MEM', 'MEN', 'MET', 'MEW', 'MHO', 'MIB', 'MIC', 'MID', 'MIG', 'MIL', 'MIM',
  'MIR', 'MIS', 'MIX', 'MOA', 'MOB', 'MOC', 'MOD', 'MOG', 'MOL', 'MOM', 'MON', 'MOO', 'MOP', 'MOR',
  'MOS', 'MOT', 'MOW', 'MUD', 'MUG', 'MUM', 'MUN', 'MUS', 'MUT', 'MYC', 'NAB', 'NAE', 'NAG', 'NAH',
  'NAM', 'NAN', 'NAP', 'NAW', 'NAY', 'NEB', 'NEE', 'NET', 'NEW', 'NIB', 'NIL', 'NIM', 'NIP', 'NIT',
  'NIX', 'NOB', 'NOD', 'NOG', 'NOH', 'NOM', 'NOO', 'NOR', 'NOS', 'NOT', 'NOW', 'NTH', 'NUB', 'NUN',
  'NUS', 'NUT', 'OAF', 'OAK', 'OAR', 'OAT', 'OBA', 'OBE', 'OBI', 'OCA', 'ODA', 'ODD', 'ODE', 'ODS',
  'OES', 'OFF', 'OFT', 'OHM', 'OHO', 'OHS', 'OIL', 'OKA', 'OKE', 'OLD', 'OLE', 'OMS', 'ONE', 'ONO',
  'ONS', 'OOH', 'OOT', 'OPE', 'OPS', 'OPT', 'ORA', 'ORB', 'ORC', 'ORE', 'ORS', 'ORT', 'OSE', 'OUD',
  'OUR', 'OUT', 'OVA', 'OWE', 'OWL', 'OWN', 'OXO', 'OXY', 'PAC', 'PAD', 'PAH', 'PAL', 'PAM', 'PAN',
  'PAP', 'PAR', 'PAS', 'PAT', 'PAW', 'PAX', 'PAY', 'PEA', 'PEC', 'PED', 'PEE', 'PEG', 'PEH', 'PEN',
  'PEP', 'PER', 'PES', 'PET', 'PEW', 'PHI', 'PHT', 'PIA', 'PIC', 'PIE', 'PIG', 'PIN', 'PIP', 'PIS',
  'PIT', 'PIU', 'PIX', 'PLY', 'POD', 'POH', 'POI', 'POL', 'POM', 'POO', 'POP', 'POT', 'POW', 'POX',
  'PRO', 'PRY', 'PSI', 'PUB', 'PUD', 'PUG', 'PUL', 'PUN', 'PUP', 'PUR', 'PUS', 'PUT', 'PYA', 'PYE',
  'PYX', 'QAT', 'QIS', 'QUA', 'RAD', 'RAG', 'RAH', 'RAI', 'RAJ', 'RAM', 'RAN', 'RAP', 'RAS', 'RAT',
  'RAW', 'RAX', 'RAY', 'REB', 'REC', 'RED', 'REE', 'REF', 'REG', 'REI', 'REM', 'REP', 'RES', 'RET',
  'REV', 'REX', 'RHO', 'RIA', 'RIB', 'RID', 'RIF', 'RIG', 'RIM', 'RIN', 'RIP', 'ROB', 'ROC', 'ROD',
  'ROE', 'ROM', 'ROT', 'ROW', 'RUB', 'RUE', 'RUG', 'RUM', 'RUN', 'RUT', 'RYA', 'RYE', 'SAB', 'SAC',
  'SAD', 'SAE', 'SAG', 'SAL', 'SAP', 'SAT', 'SAU', 'SAW', 'SAX', 'SAY', 'SEA', 'SEC', 'SEE', 'SEG',
  'SEI', 'SEL', 'SEN', 'SER', 'SET', 'SEW', 'SEX', 'SHA', 'SHE', 'SHH', 'SHY', 'SIB', 'SIC', 'SIM',
  'SIN', 'SIP', 'SIR', 'SIS', 'SIT', 'SIX', 'SKA', 'SKI', 'SKY', 'SLY', 'SOB', 'SOD', 'SOL', 'SOM',
  'SON', 'SOP', 'SOS', 'SOT', 'SOU', 'SOW', 'SOX', 'SOY', 'SPA', 'SPY', 'SRI', 'STY', 'SUB', 'SUE',
  'SUM', 'SUN', 'SUP', 'SUQ', 'SYN', 'TAB', 'TAD', 'TAE', 'TAG', 'TAJ', 'TAM', 'TAN', 'TAO', 'TAP',
  'TAR', 'TAS', 'TAT', 'TAU', 'TAV', 'TAW', 'TAX', 'TEA', 'TED', 'TEE', 'TEG', 'TEL', 'TEN', 'TET',
  'TEW', 'THE', 'THO', 'THY', 'TIC', 'TIE', 'TIL', 'TIN', 'TIP', 'TIS', 'TIT', 'TOD', 'TOE', 'TOG',
  'TOM', 'TON', 'TOO', 'TOP', 'TOR', 'TOT', 'TOW', 'TOY', 'TRY', 'TSK', 'TUB', 'TUG', 'TUI', 'TUN',
  'TUP', 'TUT', 'TUX', 'TWA', 'TWO', 'TYE', 'UDO', 'UGH', 'UKE', 'ULU', 'UMM', 'UMP', 'UNS', 'UPO',
  'UPS', 'URB', 'URD', 'URN', 'URP', 'USE', 'UTA', 'UTE', 'UTS', 'VAC', 'VAN', 'VAR', 'VAS', 'VAT',
  'VAU', 'VAV', 'VAW', 'VEE', 'VEG', 'VET', 'VEX', 'VIA', 'VID', 'VIE', 'VIG', 'VIM', 'VIS', 'VOE',
  'VOW', 'VOX', 'VUG', 'VUM', 'WAB', 'WAD', 'WAE', 'WAG', 'WAN', 'WAP', 'WAR', 'WAS', 'WAT', 'WAW',
  'WAX', 'WAY', 'WEB', 'WED', 'WEE', 'WEN', 'WET', 'WHA', 'WHO', 'WHY', 'WIG', 'WIN', 'WIS', 'WIT',
  'WIZ', 'WOE', 'WOG', 'WOK', 'WON', 'WOO', 'WOP', 'WOS', 'WOT', 'WOW', 'WRY', 'WUD', 'WYE', 'WYN',
  'XIS', 'YAH', 'YAK', 'YAM', 'YAP', 'YAR', 'YAW', 'YAY', 'YEA', 'YEH', 'YEN', 'YEP', 'YES', 'YET',
  'YEW', 'YID', 'YIN', 'YIP', 'YOB', 'YOD', 'YOK', 'YOM', 'YON', 'YOU', 'YOW', 'YUK', 'YUM', 'YUP',
  'ZAG', 'ZAP', 'ZAS', 'ZAX', 'ZED', 'ZEE', 'ZEK', 'ZEP', 'ZIG', 'ZIN', 'ZIP', 'ZIT', 'ZOA', 'ZOO',
  'ZUZ', 'ZZZ',
  // Common 4-letter words & frequent inflections (250+)
  'ACES', 'ACTS', 'AGES', 'AIDS', 'AIMS', 'AIRS', 'ALAS', 'ALES', 'ALMS', 'ALOE', 'ANTS', 'APES',
  'APEX', 'ARCH', 'ARCS', 'ARES', 'ARKS', 'ARMS', 'ARTS', 'ASKS', 'ATOM', 'AXED', 'AXES', 'AXIS',
  'BAGS', 'BAKE', 'BALE', 'BANS', 'BARN', 'BARS', 'BASE', 'BATS', 'BAYS', 'BEAD', 'BEAM', 'BEDS',
  'BEES', 'BEGS', 'BETS', 'BIDS', 'BINS', 'BITS', 'BLUE', 'BOAT', 'BOBS', 'BODY', 'BOGS', 'BOND',
  'BONE', 'BOOK', 'BOOM', 'BOOS', 'BORE', 'BOWS', 'BOYS', 'BRAG', 'BRAY', 'BUDS', 'BUGS', 'BUNS',
  'BURN', 'BURS', 'BURY', 'BUYS', 'CABS', 'CAGE', 'CAKE', 'CALM', 'CAME', 'CAMP', 'CANE', 'CANS',
  'CAPE', 'CAPS', 'CARD', 'CARE', 'CARS', 'CART', 'CASE', 'CASH', 'CAST', 'CATS', 'CAVE', 'CHAT',
  'CHEF', 'CHIN', 'CHIP', 'CHOP', 'CITE', 'CITY', 'CLAD', 'CLAM', 'CLAN', 'CLAP', 'CLAW', 'CLAY',
  'CLIP', 'CLOD', 'CLOG', 'CLUB', 'CLUE', 'COAL', 'COAT', 'COAX', 'COBS', 'CODS', 'COGS', 'COIL',
  'COIN', 'COLD', 'COME', 'CONE', 'COOK', 'COOL', 'COPS', 'COPY', 'CORD', 'CORE', 'CORK', 'CORN',
  'COST', 'COTS', 'COVE', 'COWS', 'COZY', 'CRAB', 'CRAM', 'CREW', 'CRIB', 'CROP', 'CROW', 'CUBE',
  'CUBS', 'CUDS', 'CUES', 'CUPS', 'CURB', 'CURE', 'CURL', 'CURS', 'CUTE', 'CUTS', 'DABS', 'DADS',
  'DAME', 'DAMP', 'DAMS', 'DARE', 'DARK', 'DARN', 'DART', 'DASH', 'DATA', 'DATE', 'DAWN', 'DAZE',
  'DEAL', 'DEAN', 'DEAR', 'DEBT', 'DECK', 'DEED', 'DEEM', 'DEEP', 'DEER', 'DENS', 'DENT', 'DENY',
  'DESK', 'DEWS', 'DIAL', 'DICE', 'DIED', 'DIES', 'DIET', 'DIGS', 'DIME', 'DIMS', 'DINE', 'DING',
  'DINS', 'DIPS', 'DIRT', 'DISC', 'DISH', 'DISK', 'DIVE', 'DOCK', 'DOER', 'DOES', 'DOGS', 'DOLE',
  'DOLL', 'DOME', 'DONE', 'DOOM', 'DOOR', 'DOSE', 'DOTS', 'DOVE', 'DOWN', 'DOZE', 'DRAB', 'DRAG',
  'DRAM', 'DRAW', 'DREW', 'DRIP', 'DROP', 'DRUG', 'DRUM', 'DUAL', 'DUBS', 'DUCK', 'DUCT', 'DUDE',
  'DUDS', 'DUEL', 'DUES', 'DUET', 'DUKE', 'DULL', 'DUMB', 'DUMP', 'DUNE', 'DUNG', 'DUNK', 'DUNS',
  'DUOS', 'DUSK', 'DUST', 'DUTY', 'DYED', 'DYER', 'DYES', 'EACH', 'EARL', 'EARN', 'EARS', 'EASE',
  'EAST', 'EASY', 'EATS', 'EBBS', 'ECHO', 'EDGE', 'EDIT', 'EELS', 'EGGS', 'EGOS', 'ELKS', 'ELMS',
  'ELSE', 'EMIT', 'ENDS', 'ENVY', 'EPIC', 'ERAS', 'EVEN', 'EVER', 'EVES', 'EVIL', 'EXAM', 'EXEC',
  'EXIT', 'EYED', 'EYES', 'FACE', 'FACT', 'FADE', 'FADS', 'FAIL', 'FAIR', 'FAKE', 'FALL', 'FAME',
  'FANG', 'FANS', 'FARE', 'FARM', 'FAST', 'FATE', 'FATS', 'FAWN', 'FAZE', 'FEAR', 'FEAT', 'FEED',
  'FEEL', 'FEES', 'FEET', 'FELL', 'FELT', 'FERN', 'FEUD', 'FIBS', 'FIGS', 'FILE', 'FILL', 'FILM',
  'FIND', 'FINE', 'FINS', 'FIRE', 'FIRM', 'FIRS', 'FISH', 'FIST', 'FITS', 'FIVE', 'FIZZ', 'FLAG',
  'FLAP', 'FLAT', 'FLAW', 'FLAX', 'FLAY', 'FLEA', 'FLED', 'FLEE', 'FLEW', 'FLEX', 'FLIP', 'FLIT',
  'FLOG', 'FLOP', 'FLOW', 'FLUE', 'FLUX', 'FOAL', 'FOAM', 'FOBS', 'FOES', 'FOGS', 'FOIL', 'FOLD',
  'FOLK', 'FOND', 'FONT', 'FOOD', 'FOOL', 'FOOT', 'FORD', 'FORE', 'FORK', 'FORM', 'FORT', 'FOUL',
  'FOUR', 'FOWL', 'FOXY', 'FRAY', 'FREE', 'FRET', 'FROG', 'FROM', 'FUEL', 'FULL', 'FUME', 'FUND',
  'FUNK', 'FURS', 'FURY', 'FUSE', 'FUSS', 'FUZE', 'FUZZ', 'GABS', 'GADS', 'GAGS', 'GAIN', 'GAIT',
  'GALA', 'GALE', 'GALL', 'GALS', 'GAME', 'GAMS', 'GANG', 'GAPE', 'GAPS', 'GARB', 'GASH', 'GASP',
  'GATE', 'GAVE', 'GAWK', 'GAZE', 'GEAR', 'GELS', 'GEMS', 'GENE', 'GERM', 'GETS', 'GIFT', 'GIGS',
  'GILD', 'GILL', 'GILT', 'GINS', 'GIRL', 'GIST', 'GIVE', 'GLAD', 'GLEE', 'GLEN', 'GLOW', 'GLUE',
  'GLUM', 'GLUT', 'GNAT', 'GNAW', 'GOAD', 'GOAL', 'GOAT', 'GOBS', 'GODS', 'GOES', 'GOLD', 'GOLF',
  'GONE', 'GONG', 'GOOD', 'GOOF', 'GORE', 'GORY', 'GOSH', 'GOUT', 'GOWN', 'GRAB', 'GRAD', 'GRAM',
  'GRAY', 'GREW', 'GREY', 'GRID', 'GRIM', 'GRIN', 'GRIP', 'GRIT', 'GROW', 'GRUB', 'GULF', 'GULL',
  'GULP', 'GUMS', 'GUNS', 'GURU', 'GUSH', 'GUST', 'GUTS', 'GUYS', 'GYMS', 'HACK', 'HAIL', 'HAIR',
  'HALE', 'HALF', 'HALL', 'HALO', 'HALT', 'HAMS', 'HAND', 'HANG', 'HARD', 'HARE', 'HARK', 'HARM',
  'HARP', 'HASH', 'HASP', 'HAST', 'HATE', 'HATS', 'HAUL', 'HAVE', 'HAWK', 'HAYS', 'HAZE', 'HAZY',
  'HEAD', 'HEAL', 'HEAP', 'HEAR', 'HEAT', 'HEED', 'HEEL', 'HEFT', 'HEIR', 'HELD', 'HELL', 'HELM',
  'HELP', 'HEMP', 'HEMS', 'HENS', 'HERB', 'HERD', 'HERE', 'HERO', 'HERS', 'HEWN', 'HEWS', 'HICK',
  'HIDE', 'HIGH', 'HIKE', 'HILL', 'HILT', 'HIMS', 'HIND', 'HINT', 'HIPS', 'HIRE', 'HISS', 'HITS',
  'HIVE', 'HOAX', 'HOBS', 'HOCK', 'HOED', 'HOES', 'HOGS', 'HOLD', 'HOLE', 'HOLY', 'HOME', 'HONE',
  'HONK', 'HOOD', 'HOOF', 'HOOK', 'HOOP', 'HOOT', 'HOPE', 'HOPS', 'HORN', 'HOSE', 'HOST', 'HOTS',
  'HOUR', 'HOVE', 'HOWL', 'HOWS', 'HUBS', 'HUES', 'HUFF', 'HUGE', 'HUGS', 'HULA', 'HULK', 'HULL',
  'HUMP', 'HUMS', 'HUNG', 'HUNK', 'HUNT', 'HURL', 'HURT', 'HUSH', 'HUSK', 'HUTS', 'HYMN', 'ICED',
  'ICES', 'ICON', 'IDEA', 'IDLE', 'IDLY', 'IDOL', 'ILLS', 'IMPS', 'INCH', 'INFO', 'INKS', 'INKY',
  'INNS', 'INTO', 'IONS', 'IOTA', 'IRES', 'IRKS', 'IRON', 'ISLE', 'ITEM', 'JABS', 'JACK', 'JADE',
  'JAGS', 'JAIL', 'JAMS', 'JARS', 'JAWS', 'JAYS', 'JAZZ', 'JEAN', 'JEEP', 'JEER', 'JERK', 'JEST',
  'JETS', 'JIBE', 'JIBS', 'JIGS', 'JILT', 'JINX', 'JIVE', 'JOBS', 'JOCK', 'JOGS', 'JOIN', 'JOKE',
  'JOLT', 'JOTS', 'JOYS', 'JUDO', 'JUGS', 'JUMP', 'JUNE', 'JUNK', 'JURY', 'JUST', 'JUTE', 'JUTS',
  'KALE', 'KEEL', 'KEEN', 'KEEP', 'KEGS', 'KELP', 'KENO', 'KENS', 'KEPT', 'KERB', 'KEYS', 'KHAN',
  'KICK', 'KIDS', 'KILL', 'KILN', 'KILO', 'KILT', 'KIND', 'KING', 'KINK', 'KINS', 'KIPS', 'KISS',
  'KITE', 'KITH', 'KITS', 'KIWI', 'KNEE', 'KNEW', 'KNIT', 'KNOB', 'KNOT', 'KNOW', 'KOAN', 'LABS',
  'LACE', 'LACK', 'LADS', 'LADY', 'LAGS', 'LAID', 'LAIN', 'LAIR', 'LAKE', 'LAMB', 'LAME', 'LAMP',
  'LAMS', 'LAND', 'LANE', 'LANK', 'LAPS', 'LARD', 'LARK', 'LASH', 'LASS', 'LAST', 'LATE', 'LATH',
  'LAUD', 'LAVA', 'LAWN', 'LAWS', 'LAYS', 'LAZE', 'LAZY', 'LEAD', 'LEAF', 'LEAK', 'LEAN', 'LEAP',
  'LEAS', 'LEEK', 'LEER', 'LEES', 'LEFT', 'LEGS', 'LEND', 'LENS', 'LENT', 'LESS', 'LEST', 'LETS',
  'LEVY', 'LEWD', 'LIAR', 'LICE', 'LICK', 'LIDS', 'LIED', 'LIEN', 'LIES', 'LIFE', 'LIFT', 'LIKE',
  'LILT', 'LILY', 'LIMB', 'LIME', 'LIMP', 'LINE', 'LING', 'LINK', 'LINT', 'LION', 'LIPS', 'LISP',
  'LIST', 'LITE', 'LIVE', 'LOAD', 'LOAF', 'LOAM', 'LOAN', 'LOBE', 'LOBS', 'LOCH', 'LOCK', 'LOCO',
  'LODE', 'LOFT', 'LOGE', 'LOGO', 'LOGS', 'LOIN', 'LONE', 'LONG', 'LOOK', 'LOOM', 'LOON', 'LOOP',
  'LOOT', 'LOPE', 'LOPS', 'LORD', 'LORE', 'LOSE', 'LOSS', 'LOST', 'LOTH', 'LOTS', 'LOUD', 'LOUT',
  'LOVE', 'LOWS', 'LUAU', 'LUBE', 'LUCK', 'LUGE', 'LUGS', 'LULL', 'LUMP', 'LUNG', 'LURE', 'LURK',
  'LUSH', 'LUST', 'LUTE', 'LUXE', 'LYNX', 'LYRE',
];

export const SCRABBLE_DICTIONARY_LIST: readonly string[] = Array.from(
  new Set([...ENGLISH_WORD_SET, ...WORDLE_WORD_SET, ...SCRABBLE_CURATED_WORDS])
);

export const SCRABBLE_DICTIONARY_SET: ReadonlySet<string> = new Set(SCRABBLE_DICTIONARY_LIST);

// Precompute words of length 2..7 with letter histograms for sub-millisecond findAnyLegalScrabbleMove
interface IndexedWord {
  word: string;
  letters: number[]; // length 26
}

const SCRABBLE_WORDS_2_TO_7: IndexedWord[] = SCRABBLE_DICTIONARY_LIST.filter(
  (w) => w.length >= 2 && w.length <= 7
).map((word) => {
  const letters = new Array<number>(26).fill(0);
  for (let i = 0; i < word.length; i++) {
    const code = word.charCodeAt(i) - 65;
    if (code >= 0 && code < 26) letters[code]!++;
  }
  return { word, letters };
});

export interface ScrabblePlacedTile {
  readonly tileId: string;
  readonly letter: string; // 'A'..'Z' or '_'
  readonly assignedLetter: string; // 'A'..'Z'
  readonly points: number; // 0 if blank
  readonly isBlank: boolean;
  readonly placedBy: string;
  readonly turnPlaced: number;
}

export interface ScrabblePlacement {
  readonly row: number;
  readonly col: number;
  readonly tileId: string;
  readonly assignedLetter?: string;
}

export type ScrabbleMove =
  | { type: 'play_word'; placements: ScrabblePlacement[] }
  | { type: 'exchange_tiles'; tileIds: string[] }
  | { type: 'pass_turn' };

export interface ScrabbleLastMoveSummary {
  readonly player: string;
  readonly type: 'play_word' | 'exchange_tiles' | 'pass_turn';
  readonly words: readonly string[];
  readonly score: number;
  readonly placements: readonly { row: number; col: number }[];
}

export interface ScrabbleState {
  readonly players: readonly string[];
  readonly scores: Readonly<Record<string, number>>;
  readonly currentPlayerIndex: number;
  readonly board: readonly (readonly (ScrabblePlacedTile | null)[])[];
  readonly racks: Readonly<Record<string, readonly ScrabbleTile[]>>;
  readonly bag: readonly ScrabbleTile[];
  readonly consecutivePasses: number;
  readonly consecutiveScoreless: number;
  readonly moveCount: number;
  readonly lastMove: ScrabbleLastMoveSummary | null;
  readonly lastAction: string;
  readonly done: boolean;
}

export interface ScrabbleViewState {
  readonly players: readonly string[];
  readonly scores: Readonly<Record<string, number>>;
  readonly currentPlayerIndex: number;
  readonly currentPlayerId: string;
  readonly board: readonly (readonly (ScrabblePlacedTile | null)[])[];
  readonly myRack: readonly ScrabbleTile[];
  readonly rackCounts: Readonly<Record<string, number>>;
  readonly bagCount: number;
  readonly consecutivePasses: number;
  readonly moveCount: number;
  readonly lastMove: ScrabbleLastMoveSummary | null;
  readonly lastAction: string;
  readonly done: boolean;
}

function createEmptyBoard(): (ScrabblePlacedTile | null)[][] {
  return Array.from({ length: SCRABBLE_BOARD_SIZE }, () =>
    Array.from({ length: SCRABBLE_BOARD_SIZE }, () => null)
  );
}

function isBoardEmpty(board: readonly (readonly (ScrabblePlacedTile | null)[])[]): boolean {
  for (let r = 0; r < SCRABBLE_BOARD_SIZE; r++) {
    for (let c = 0; c < SCRABBLE_BOARD_SIZE; c++) {
      if (board[r]?.[c] !== null) return false;
    }
  }
  return true;
}

function rackPointSum(rack: readonly ScrabbleTile[]): number {
  let sum = 0;
  for (const t of rack) sum += t.points;
  return sum;
}

export interface ScrabblePlayEvaluation {
  readonly words: string[];
  readonly score: number;
  readonly nextBoard: (ScrabblePlacedTile | null)[][];
  readonly usedTileIds: Set<string>;
  readonly placedCoords: { row: number; col: number }[];
}

export function evaluateScrabblePlay(
  board: readonly (readonly (ScrabblePlacedTile | null)[])[],
  rack: readonly ScrabbleTile[],
  placements: readonly ScrabblePlacement[],
  player = 'player',
  turnNumber = 1
): { ok: true; value: ScrabblePlayEvaluation } | { ok: false; error: string } {
  if (!Array.isArray(placements) || placements.length === 0) {
    return { ok: false, error: 'Place at least one tile on the board' };
  }
  if (placements.length > SCRABBLE_RACK_SIZE) {
    return { ok: false, error: 'Cannot place more than 7 tiles in one turn' };
  }

  const rackById = new Map<string, ScrabbleTile>();
  for (const t of rack) rackById.set(t.id, t);

  const usedTileIds = new Set<string>();
  const placedMap = new Map<string, ScrabblePlacedTile>();
  const placedCoords: { row: number; col: number }[] = [];

  for (const p of placements) {
    if (
      !Number.isInteger(p.row) ||
      !Number.isInteger(p.col) ||
      p.row < 0 ||
      p.row >= SCRABBLE_BOARD_SIZE ||
      p.col < 0 ||
      p.col >= SCRABBLE_BOARD_SIZE
    ) {
      return { ok: false, error: 'Placement coordinates out of bounds' };
    }
    const key = `${p.row},${p.col}`;
    if (placedMap.has(key)) {
      return { ok: false, error: 'Duplicate placement square' };
    }
    if (board[p.row]![p.col] !== null) {
      return { ok: false, error: `Square (${p.row}, ${p.col}) is already occupied` };
    }
    if (usedTileIds.has(p.tileId)) {
      return { ok: false, error: 'Cannot use the same tile twice' };
    }
    const tile = rackById.get(p.tileId);
    if (!tile) {
      return { ok: false, error: 'Selected tile is not in your rack' };
    }

    let assignedLetter = tile.letter;
    if (tile.isBlank) {
      const raw = typeof p.assignedLetter === 'string' ? p.assignedLetter.trim().toUpperCase() : '';
      if (!/^[A-Z]$/.test(raw)) {
        return { ok: false, error: 'Blank tile must be assigned a single letter A–Z' };
      }
      assignedLetter = raw;
    } else if (p.assignedLetter !== undefined) {
      const raw = p.assignedLetter.trim().toUpperCase();
      if (raw && raw !== tile.letter) {
        return { ok: false, error: 'Non-blank tile cannot change its letter' };
      }
    }

    usedTileIds.add(p.tileId);
    placedCoords.push({ row: p.row, col: p.col });
    placedMap.set(key, {
      tileId: tile.id,
      letter: tile.letter,
      assignedLetter,
      points: tile.isBlank ? 0 : tile.points,
      isBlank: tile.isBlank,
      placedBy: player,
      turnPlaced: turnNumber,
    });
  }

  // Alignment check: all same row or all same col
  const allSameRow = placements.every((p) => p.row === placements[0]!.row);
  const allSameCol = placements.every((p) => p.col === placements[0]!.col);
  if (!allSameRow && !allSameCol) {
    return { ok: false, error: 'All placed tiles must lie in a single row or column' };
  }

  const getCell = (r: number, c: number): ScrabblePlacedTile | null => {
    if (r < 0 || r >= SCRABBLE_BOARD_SIZE || c < 0 || c >= SCRABBLE_BOARD_SIZE) return null;
    return placedMap.get(`${r},${c}`) ?? board[r]![c]!;
  };

  // Contiguity check along main line
  if (placements.length > 1) {
    if (allSameRow) {
      const r = placements[0]!.row;
      const minC = Math.min(...placements.map((p) => p.col));
      const maxC = Math.max(...placements.map((p) => p.col));
      for (let c = minC; c <= maxC; c++) {
        if (!getCell(r, c)) {
          return { ok: false, error: 'Placed tiles must form a contiguous line without gaps' };
        }
      }
    } else {
      const c = placements[0]!.col;
      const minR = Math.min(...placements.map((p) => p.row));
      const maxR = Math.max(...placements.map((p) => p.row));
      for (let r = minR; r <= maxR; r++) {
        if (!getCell(r, c)) {
          return { ok: false, error: 'Placed tiles must form a contiguous line without gaps' };
        }
      }
    }
  }

  const boardEmpty = isBoardEmpty(board);
  if (boardEmpty) {
    if (placements.length < 2) {
      return { ok: false, error: 'First word must be at least 2 letters long' };
    }
    if (!placedMap.has('7,7')) {
      return { ok: false, error: 'First word must cover the center star (H8)' };
    }
  } else {
    // Must touch at least one existing board tile orthogonally
    let touchesExisting = false;
    const dirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const;
    for (const p of placements) {
      for (const [dr, dc] of dirs) {
        const nr = p.row + dr;
        const nc = p.col + dc;
        if (
          nr >= 0 &&
          nr < SCRABBLE_BOARD_SIZE &&
          nc >= 0 &&
          nc < SCRABBLE_BOARD_SIZE &&
          board[nr]![nc] !== null
        ) {
          touchesExisting = true;
          break;
        }
      }
      if (touchesExisting) break;
    }
    if (!touchesExisting) {
      return { ok: false, error: 'New tiles must connect to existing tiles on the board' };
    }
  }

  // Extract formed words & score them
  const seenSpans = new Set<string>();
  const words: string[] = [];
  let totalScore = 0;

  const extractAndScoreWord = (
    startR: number,
    startC: number,
    dr: number,
    dc: number
  ): string | null => {
    let r = startR;
    let c = startC;
    while (getCell(r - dr, c - dc) !== null) {
      r -= dr;
      c -= dc;
    }
    const spanKey = `${dr},${dc}:${r},${c}`;
    if (seenSpans.has(spanKey)) return null;

    const cells: { r: number; c: number; tile: ScrabblePlacedTile }[] = [];
    while (true) {
      const tile = getCell(r, c);
      if (!tile) break;
      cells.push({ r, c, tile });
      r += dr;
      c += dc;
    }

    if (cells.length < 2) return null;
    seenSpans.add(spanKey);

    let wordStr = '';
    let letterSum = 0;
    let wordMultiplier = 1;

    for (const cell of cells) {
      wordStr += cell.tile.assignedLetter;
      const isNew = placedMap.has(`${cell.r},${cell.c}`);
      const basePts = cell.tile.points;
      if (isNew) {
        const bonus = SCRABBLE_BOARD_BONUSES[cell.r]![cell.c];
        if (bonus === 'DL') {
          letterSum += basePts * 2;
        } else if (bonus === 'TL') {
          letterSum += basePts * 3;
        } else {
          letterSum += basePts;
          if (bonus === 'DW' || bonus === 'CENTER') {
            wordMultiplier *= 2;
          } else if (bonus === 'TW') {
            wordMultiplier *= 3;
          }
        }
      } else {
        letterSum += basePts;
      }
    }

    if (!SCRABBLE_DICTIONARY_SET.has(wordStr)) {
      return `INVALID:${wordStr}`;
    }

    words.push(wordStr);
    totalScore += letterSum * wordMultiplier;
    return wordStr;
  };

  // For single tile placement check both axes; for multi-tile check primary + cross axes
  for (const p of placements) {
    const h = extractAndScoreWord(p.row, p.col, 0, 1);
    if (h?.startsWith('INVALID:')) {
      return { ok: false, error: `"${h.slice(8)}" is not in the Scrabble dictionary` };
    }
    const v = extractAndScoreWord(p.row, p.col, 1, 0);
    if (v?.startsWith('INVALID:')) {
      return { ok: false, error: `"${v.slice(8)}" is not in the Scrabble dictionary` };
    }
  }

  if (words.length === 0) {
    return { ok: false, error: 'Placement must form at least one 2+ letter word' };
  }

  if (placements.length === SCRABBLE_RACK_SIZE) {
    totalScore += SCRABBLE_BINGO_BONUS;
  }

  const nextBoard = board.map((row, r) =>
    row.map((cell, c) => placedMap.get(`${r},${c}`) ?? cell)
  );

  return {
    ok: true,
    value: {
      words,
      score: totalScore,
      nextBoard,
      usedTileIds,
      placedCoords,
    },
  };
}

function buildPlacementsForWordOnBoard(
  board: readonly (readonly (ScrabblePlacedTile | null)[])[],
  rack: readonly ScrabbleTile[],
  word: string,
  startR: number,
  startC: number,
  dr: number,
  dc: number
): ScrabblePlacement[] | null {
  const len = word.length;
  const endR = startR + dr * (len - 1);
  const endC = startC + dc * (len - 1);
  if (
    startR < 0 ||
    startC < 0 ||
    endR >= SCRABBLE_BOARD_SIZE ||
    endC >= SCRABBLE_BOARD_SIZE
  ) {
    return null;
  }

  // Must not be bounded immediately before or after by another tile unless that changes the word
  const prevR = startR - dr;
  const prevC = startC - dc;
  if (prevR >= 0 && prevC >= 0 && board[prevR]?.[prevC] !== null) return null;
  const nextR = endR + dr;
  const nextC = endC + dc;
  if (
    nextR < SCRABBLE_BOARD_SIZE &&
    nextC < SCRABBLE_BOARD_SIZE &&
    board[nextR]?.[nextC] !== null
  ) {
    return null;
  }

  const available = rack.slice();
  const placements: ScrabblePlacement[] = [];

  for (let i = 0; i < len; i++) {
    const r = startR + dr * i;
    const c = startC + dc * i;
    const ch = word[i]!;
    const existing = board[r]![c];
    if (existing !== null) {
      if (existing.assignedLetter !== ch) return null;
      continue;
    }

    let idx = available.findIndex((t) => !t.isBlank && t.letter === ch);
    let isBlank = false;
    if (idx === -1) {
      idx = available.findIndex((t) => t.isBlank);
      isBlank = true;
    }
    if (idx === -1) return null;
    const chosen = available.splice(idx, 1)[0]!;
    placements.push({
      row: r,
      col: c,
      tileId: chosen.id,
      ...(isBlank ? { assignedLetter: ch } : {}),
    });
  }

  return placements.length > 0 ? placements : null;
}

/**
 * Find any valid 1-word horizontal or vertical play from `rack` on `board`.
 * Returns `null` if no legal play exists with the current rack & dictionary.
 */
export function findAnyLegalScrabbleMove(
  board: readonly (readonly (ScrabblePlacedTile | null)[])[],
  rack: readonly ScrabbleTile[]
): ScrabbleMove | null {
  if (rack.length === 0) return null;

  const rackCounts = new Array<number>(26).fill(0);
  let blanks = 0;
  for (const t of rack) {
    if (t.isBlank) {
      blanks++;
    } else {
      const code = t.letter.charCodeAt(0) - 65;
      if (code >= 0 && code < 26) rackCounts[code]!++;
    }
  }

  const empty = isBoardEmpty(board);
  if (empty) {
    for (const entry of SCRABBLE_WORDS_2_TO_7) {
      let neededBlanks = 0;
      for (let c = 0; c < 26; c++) {
        const diff = entry.letters[c]! - rackCounts[c]!;
        if (diff > 0) neededBlanks += diff;
      }
      if (neededBlanks <= blanks) {
        const startCol = Math.max(0, 7 - Math.floor(entry.word.length / 2));
        const placements = buildPlacementsForWordOnBoard(
          board,
          rack,
          entry.word,
          7,
          startCol,
          0,
          1
        );
        if (placements) {
          const check = evaluateScrabblePlay(board, rack, placements);
          if (check.ok) return { type: 'play_word', placements };
        }
      }
    }
    return null;
  }

  // Collect board tiles and adjacent empty anchor cells
  const occupiedByLetter = new Map<string, { row: number; col: number }[]>();
  const anchorCells: { row: number; col: number }[] = [];
  const seenAnchors = new Set<string>();
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  for (let r = 0; r < SCRABBLE_BOARD_SIZE; r++) {
    for (let c = 0; c < SCRABBLE_BOARD_SIZE; c++) {
      const cell = board[r]![c];
      if (cell) {
        const list = occupiedByLetter.get(cell.assignedLetter) ?? [];
        list.push({ row: r, col: c });
        occupiedByLetter.set(cell.assignedLetter, list);
        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (
            nr >= 0 &&
            nr < SCRABBLE_BOARD_SIZE &&
            nc >= 0 &&
            nc < SCRABBLE_BOARD_SIZE &&
            board[nr]![nc] === null
          ) {
            const key = `${nr},${nc}`;
            if (!seenAnchors.has(key)) {
              seenAnchors.add(key);
              anchorCells.push({ row: nr, col: nc });
            }
          }
        }
      }
    }
  }

  // 1) Try fast 1-tile plays at anchor cells
  const triedTiles = new Set<string>();
  for (const tile of rack) {
    const letters = tile.isBlank ? ['E', 'S', 'A', 'R', 'T', 'I', 'O', 'N'] : [tile.letter];
    for (const letter of letters) {
      if (triedTiles.has(letter)) continue;
      triedTiles.add(letter);
      for (const anchor of anchorCells) {
        const placements: ScrabblePlacement[] = [
          {
            row: anchor.row,
            col: anchor.col,
            tileId: tile.id,
            ...(tile.isBlank ? { assignedLetter: letter } : {}),
          },
        ];
        if (evaluateScrabblePlay(board, rack, placements).ok) {
          return { type: 'play_word', placements };
        }
      }
    }
  }

  // 2) Try words built from rack + 1 board letter anchored on a matching board cell
  const pureRackWords: string[] = [];
  for (const entry of SCRABBLE_WORDS_2_TO_7) {
    let missing = 0;
    let missingCode = -1;
    for (let c = 0; c < 26; c++) {
      const diff = entry.letters[c]! - rackCounts[c]!;
      if (diff > 0) {
        missing += diff;
        if (diff === 1) missingCode = c;
      }
      if (missing > blanks + 1) break;
    }
    if (missing <= blanks) {
      pureRackWords.push(entry.word);
    }

    if (missing <= blanks + 1) {
      // If missing === blanks + 1, anchor must be the missing letter; otherwise any letter in word
      const candidateLetters =
        missing === blanks + 1 && missingCode >= 0
          ? [String.fromCharCode(65 + missingCode)]
          : Array.from(new Set(entry.word.split('')));

      for (const anchorLetter of candidateLetters) {
        const positions = occupiedByLetter.get(anchorLetter);
        if (!positions) continue;
        for (let idx = 0; idx < entry.word.length; idx++) {
          if (entry.word[idx] !== anchorLetter) continue;
          for (const pos of positions) {
            for (const [dr, dc] of [
              [0, 1],
              [1, 0],
            ] as const) {
              const startR = pos.row - dr * idx;
              const startC = pos.col - dc * idx;
              const placements = buildPlacementsForWordOnBoard(
                board,
                rack,
                entry.word,
                startR,
                startC,
                dr,
                dc
              );
              if (placements && evaluateScrabblePlay(board, rack, placements).ok) {
                return { type: 'play_word', placements };
              }
            }
          }
        }
      }
    }
  }

  // 3) Parallel/adjacent hook using shortest pure rack words through anchor cells
  pureRackWords.sort((a, b) => a.length - b.length);
  for (const word of pureRackWords.slice(0, 18)) {
    for (const anchor of anchorCells) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
      ] as const) {
        for (let offset = 0; offset < word.length; offset++) {
          const startR = anchor.row - dr * offset;
          const startC = anchor.col - dc * offset;
          const placements = buildPlacementsForWordOnBoard(
            board,
            rack,
            word,
            startR,
            startC,
            dr,
            dc
          );
          if (placements && evaluateScrabblePlay(board, rack, placements).ok) {
            return { type: 'play_word', placements };
          }
        }
      }
    }
  }

  return null;
}

function finalizeScrabbleGame(
  state: ScrabbleState,
  finisherId: string | null,
  reason: string
): ScrabbleState {
  const nextScores: Record<string, number> = { ...state.scores };
  let totalUnplayed = 0;

  for (const p of state.players) {
    const rem = rackPointSum(state.racks[p] ?? []);
    if (p !== finisherId) {
      nextScores[p] = (nextScores[p] ?? 0) - rem;
      totalUnplayed += rem;
    }
  }

  if (finisherId !== null) {
    nextScores[finisherId] = (nextScores[finisherId] ?? 0) + totalUnplayed;
  }

  return {
    ...state,
    scores: nextScores,
    done: true,
    lastAction: reason,
  };
}

export const scrabbleGame: Game<ScrabbleState, ScrabbleMove, Record<string, never>> = {
  setup(players, _settings, rng) {
    if (players.length < 2 || players.length > 4) {
      throw new Error(`Scrabble requires 2 to 4 players, got ${players.length}`);
    }
    const ordered = players.slice();
    let bag = createScrabbleBag(rng);
    const racks: Record<string, ScrabbleTile[]> = {};

    for (const p of ordered) {
      const { drawn, bag: nextBag } = drawScrabbleTiles(bag, SCRABBLE_RACK_SIZE);
      racks[p] = drawn;
      bag = nextBag;
    }

    const scores = Object.fromEntries(ordered.map((p) => [p, 0]));
    return {
      players: ordered,
      scores,
      currentPlayerIndex: 0,
      board: createEmptyBoard(),
      racks,
      bag,
      consecutivePasses: 0,
      consecutiveScoreless: 0,
      moveCount: 0,
      lastMove: null,
      lastAction: `Match started — ${ordered[0]}'s turn (cover center star H8)`,
      done: false,
    };
  },

  validate(state, player, move) {
    if (state.done) return 'Match is finished';
    const current = state.players[state.currentPlayerIndex];
    if (player !== current) return 'Not your turn';

    switch (move.type) {
      case 'play_word': {
        const rack = state.racks[player] ?? [];
        const res = evaluateScrabblePlay(
          state.board,
          rack,
          move.placements,
          player,
          state.moveCount + 1
        );
        return res.ok ? null : res.error;
      }

      case 'exchange_tiles': {
        if (state.bag.length < SCRABBLE_RACK_SIZE) {
          return 'At least 7 tiles must remain in the bag to exchange';
        }
        if (!Array.isArray(move.tileIds) || move.tileIds.length === 0) {
          return 'Select at least 1 tile to exchange';
        }
        if (move.tileIds.length > SCRABBLE_RACK_SIZE) {
          return 'Cannot exchange more than 7 tiles';
        }
        const rack = state.racks[player] ?? [];
        const rackIds = new Set(rack.map((t) => t.id));
        const seen = new Set<string>();
        for (const id of move.tileIds) {
          if (!rackIds.has(id)) return 'Tile not in your rack';
          if (seen.has(id)) return 'Duplicate tile selected for exchange';
          seen.add(id);
        }
        return null;
      }

      case 'pass_turn':
        return null;

      default:
        return 'Unknown move';
    }
  },

  apply(state, player, move, rng) {
    const nextIndex = (state.currentPlayerIndex + 1) % state.players.length;
    const nextMoveCount = state.moveCount + 1;

    switch (move.type) {
      case 'play_word': {
        const rack = state.racks[player] ?? [];
        const evalRes = evaluateScrabblePlay(
          state.board,
          rack,
          move.placements,
          player,
          nextMoveCount
        );
        if (!evalRes.ok) {
          throw new Error(evalRes.error);
        }
        const { words, score, nextBoard, usedTileIds, placedCoords } = evalRes.value;
        const remainingRack = rack.filter((t) => !usedTileIds.has(t.id));
        const needCount = Math.min(SCRABBLE_RACK_SIZE - remainingRack.length, state.bag.length);
        const { drawn, bag: nextBag } = drawScrabbleTiles(state.bag, needCount);
        const nextRack = [...remainingRack, ...drawn];

        const nextScores = {
          ...state.scores,
          [player]: (state.scores[player] ?? 0) + score,
        };
        const nextRacks = {
          ...state.racks,
          [player]: nextRack,
        };

        const summary: ScrabbleLastMoveSummary = {
          player,
          type: 'play_word',
          words,
          score,
          placements: placedCoords,
        };

        const updatedState: ScrabbleState = {
          ...state,
          scores: nextScores,
          currentPlayerIndex: nextIndex,
          board: nextBoard,
          racks: nextRacks,
          bag: nextBag,
          consecutivePasses: 0,
          consecutiveScoreless: 0,
          moveCount: nextMoveCount,
          lastMove: summary,
          lastAction: `${player} played ${words.join(', ')} for +${score} pts`,
        };

        if (nextRack.length === 0 && nextBag.length === 0) {
          return finalizeScrabbleGame(
            updatedState,
            player,
            `${player} went out with ${words.join(', ')} (+${score} pts)!`
          );
        }

        return updatedState;
      }

      case 'exchange_tiles': {
        const rack = state.racks[player] ?? [];
        const exchangeIds = new Set(move.tileIds);
        const kept = rack.filter((t) => !exchangeIds.has(t.id));
        const returned = rack.filter((t) => exchangeIds.has(t.id));

        const { drawn, bag: afterDraw } = drawScrabbleTiles(state.bag, returned.length);
        const nextRack = [...kept, ...drawn];
        const nextBag = rng.shuffle([...afterDraw, ...returned]);
        const nextScoreless = state.consecutiveScoreless + 1;

        const nextState: ScrabbleState = {
          ...state,
          currentPlayerIndex: nextIndex,
          racks: {
            ...state.racks,
            [player]: nextRack,
          },
          bag: nextBag,
          consecutivePasses: 0,
          consecutiveScoreless: nextScoreless,
          moveCount: nextMoveCount,
          lastMove: {
            player,
            type: 'exchange_tiles',
            words: [],
            score: 0,
            placements: [],
          },
          lastAction: `${player} exchanged ${returned.length} tile${returned.length === 1 ? '' : 's'}`,
        };

        if (nextScoreless >= state.players.length * 3) {
          return finalizeScrabbleGame(
            nextState,
            null,
            'Match ended after consecutive scoreless turns'
          );
        }
        return nextState;
      }

      case 'pass_turn': {
        const nextPasses = state.consecutivePasses + 1;
        const nextScoreless = state.consecutiveScoreless + 1;
        const nextState: ScrabbleState = {
          ...state,
          currentPlayerIndex: nextIndex,
          consecutivePasses: nextPasses,
          consecutiveScoreless: nextScoreless,
          moveCount: nextMoveCount,
          lastMove: {
            player,
            type: 'pass_turn',
            words: [],
            score: 0,
            placements: [],
          },
          lastAction: `${player} passed`,
        };

        if (nextPasses >= state.players.length * 2 || nextScoreless >= state.players.length * 3) {
          return finalizeScrabbleGame(
            nextState,
            null,
            `Match ended after ${nextPasses} consecutive passes`
          );
        }
        return nextState;
      }
    }
  },

  view(state, viewer): ScrabbleViewState {
    const rackCounts: Record<string, number> = {};
    for (const p of state.players) {
      rackCounts[p] = state.racks[p]?.length ?? 0;
    }
    return {
      players: state.players,
      scores: state.scores,
      currentPlayerIndex: state.currentPlayerIndex,
      currentPlayerId: state.players[state.currentPlayerIndex]!,
      board: state.board,
      myRack: state.racks[viewer] ?? [],
      rackCounts,
      bagCount: state.bag.length,
      consecutivePasses: state.consecutivePasses,
      moveCount: state.moveCount,
      lastMove: state.lastMove,
      lastAction: state.lastAction,
      done: state.done,
    };
  },

  result(state) {
    if (!state.done) return null;
    return buildScoreResult(state.players.slice(), { ...state.scores }, { rankOrder: 'desc' });
  },

  onTimeout(state, rng) {
    if (state.done) return state;
    const current = state.players[state.currentPlayerIndex]!;
    return scrabbleGame.apply(state, current, { type: 'pass_turn' }, rng);
  },
};
