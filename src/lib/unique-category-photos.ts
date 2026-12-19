import { getImageUrl } from "@/lib/getImageUrl";
import { stock, unsplash } from "@/lib/stock-photos";

/**
 * Photo candidates per service, used where many categories sit side by side
 * (e.g. the home page "Popular services" masonry) so no two cards share a photo.
 *
 * Every Unsplash id below was checked visually against its label. Keep new
 * additions on-topic: the photo must show the actual service.
 */
const p = {
  // Writing, editing, languages
  penWriting: unsplash("photo-1455390582262-044cdead277a"),
  laptopTyping: unsplash("photo-1486312338219-ce68d2c6f44d"),
  bloggerDesk: unsplash("photo-1499750310107-5fef28a66643"),
  notebookDesk: unsplash("photo-1501504905252-473c47e087f8"),
  notebookCoffee: unsplash("photo-1488190211105-8b0e65b80b4e"),
  notesPen: unsplash("photo-1517842645767-c639042777db"),
  journal: unsplash("photo-1456324504439-367cee3b3c32"),
  fountainPen: unsplash("photo-1471107340929-a87cd0f5b5f3"),
  editingPaper: unsplash("photo-1434030216411-0b793f4b4173"),
  signingPaper: unsplash("photo-1521791055366-0d553872125f"),
  openBooks: unsplash("photo-1457369804613-52c61a468e7d"),
  library: unsplash("photo-1532012197267-da84d127e765"),
  loveToLearn: unsplash("photo-1546410531-bb4caa6b424d"),

  // Marketing
  seoSketches: unsplash("photo-1432888498266-38ffec3eaf0a"),
  marketingStrategy: unsplash("photo-1533750349088-cd871a92f312"),
  digitalMarketing: unsplash("photo-1557838923-2985c318be48"),
  analyticsDashboard: unsplash("photo-1551288049-bebda4e38f71"),
  laptopCharts: unsplash("photo-1504868584819-f8e8b4b6d7e3"),
  socialApps: unsplash("photo-1611162617213-7d7a39e9b1d7"),
  instagram: unsplash("photo-1611162616305-c69b3fa7fbe0"),
  socialMediaLetters: unsplash("photo-1562577309-4932fdd64cd1"),
  laptopStrategy: unsplash("photo-1556155092-490a1ba16284"),
  growthGraph: unsplash("photo-1543286386-713bdd548da4"),

  // Programming & tech
  code: unsplash("photo-1555066931-4365d14bab8c"),
  codeLaptop: unsplash("photo-1517694712202-14dd9538aa97"),
  codeCss: unsplash("photo-1542831371-29b0f74f9713"),
  codeDesk: unsplash("photo-1587620962725-abab7fe55159"),
  codeEditor: unsplash("photo-1607799279861-4dd421887fb3"),
  codeMonitors: unsplash("photo-1504639725590-34d0984388bd"),
  codePython: unsplash("photo-1515879218367-8466d910aaa4"),
  matrix: unsplash("photo-1526374965328-7f61d4dc18c5"),
  circuitBoard: unsplash("photo-1550751827-4bd374c3f58b"),
  homeScreen: unsplash("photo-1512941937669-90a1b58e7e9c"),
  appInHand: unsplash("photo-1551650975-87deedd944c3"),
  serverRack: unsplash("photo-1558494949-ef010cbdcc31"),
  networkCables: unsplash("photo-1544197150-b99a580bb7a8"),
  ai: unsplash("photo-1677442136019-21780ecad995"),
  robot: unsplash("photo-1620712943543-bcc4688e7485"),
  blockchain: unsplash("photo-1639762681485-074b7f938ba0"),
  gamepad: unsplash("photo-1552820728-8b83bb6b773f"),
  gameDev: unsplash("photo-1556438064-2d7646166914"),
  openShop: unsplash("photo-1472851294608-062f824d29cc"),
  cardReader: unsplash("photo-1556742502-ec7c0e9f34b1"),
  laptopAndPhone: unsplash("photo-1563986768609-322da13575f3"),

  // Device repair & IT
  pcInternals: unsplash("photo-1597872200969-2b65d56bd16b"),
  soldering: unsplash("photo-1563770660941-20978e870e26"),
  phoneOnDesk: unsplash("photo-1512054502232-10a0a035d672"),
  cctvWall: unsplash("photo-1557597774-9d273605dfa9"),
  printer: unsplash("photo-1612815154858-60aa4c59eaa6"),

  // Design & creative
  tabletDrawing: unsplash("photo-1558655146-9f40138edfeb"),
  wireframeTablet: unsplash("photo-1586717791821-3f44a563fa4c"),
  uxSketch: unsplash("photo-1581291518857-4e27b48ff24e"),
  graphicMonitor: unsplash("photo-1609921212029-bb5a28e60960"),
  paintBrush: unsplash("photo-1513364776144-60967b0f800f"),
  vintageCamera: unsplash("photo-1452587925148-ce544e77e70d"),
  dslr: unsplash("photo-1502920917128-1aa500764cbd"),
  videoTimeline: unsplash("photo-1574717024653-61fd2cf4d44d"),
  filming: unsplash("photo-1492691527719-9d1e07e534b4"),
  musicRoom: unsplash("photo-1511379938547-c1f69419868d"),
  recordingStudio: unsplash("photo-1598488035139-bdbb2231ce04"),
  microphone: unsplash("photo-1590602847861-f357a9332bbc"),
  render3d: unsplash("photo-1618005182384-a83a8bd57fbe"),

  // Business & office
  calculatorForms: unsplash("photo-1554224154-26032ffc0d07"),
  phoneCalculator: unsplash("photo-1554224155-8d04cb21cd6c"),
  taxStatement: unsplash("photo-1586486855514-8c633cc6fd38"),
  lawLibrary: unsplash("photo-1505664194779-8beaceb93744"),
  teamLaptops: unsplash("photo-1521737711867-e3b97375f902"),
  officeDesk: unsplash("photo-1553877522-43269d4ea984"),
  officeHallway: unsplash("photo-1497366216548-37526070297c"),
  businessman: unsplash("photo-1560250097-0b93528c311a"),
  houseKeys: unsplash("photo-1560518883-ce09059eeffa"),
  laptopNotes: unsplash("photo-1454165804606-c3d57bc86b40"),
  coworkers: unsplash("photo-1551434678-e076c223a692"),
  openOffice: unsplash("photo-1556761175-b413da4baf72"),
  presentation: unsplash("photo-1517245386807-bb43f82c33c4"),
  boardroom: unsplash("photo-1542744173-8e7e53415bb0"),
  suit: unsplash("photo-1507679799987-c73779587ccf"),

  // Domestic & care
  child: unsplash("photo-1503454537195-1dcabb73ffb9"),
  elderCare: unsplash("photo-1576765608535-5f04d1e3f289"),
  catering: unsplash("photo-1555244162-803834f70033"),
  fineDining: unsplash("photo-1414235077428-338989a2e8c0"),
  puppy: unsplash("photo-1583512603805-3cc6b41f3edb"),
  dogsRunning: unsplash("photo-1548199973-03cce0bbc87b"),
  catAndDog: unsplash("photo-1450778869180-41d0601e046e"),

  doctorWithSenior: unsplash("photo-1631217868264-e5b90bb7e133"),
  nurseVisit: unsplash("photo-1576765974257-b414b9ea0051"),
  seniorCouple: unsplash("photo-1559234938-b60fff04894d"),
  seniorPortrait: unsplash("photo-1447005497901-b3e9ee359928"),
  holdingHands: unsplash("photo-1584515933487-779824d29309"),
  happyDog: unsplash("photo-1587300003388-59208cc962cb"),
  dogsPlaying: unsplash("photo-1558929996-da64ba858215"),
  dogRunningGrass: unsplash("photo-1534361960057-19889db9621e"),

  // Health & beauty
  massageOil: unsplash("photo-1544161515-4ab6ce6db874"),
  massage: unsplash("photo-1519823551278-64ac92734fb1"),
  workout: unsplash("photo-1571019613454-1cb2f99b2d8b"),
  yoga: unsplash("photo-1544367567-0f2fcb009e0b"),
  meditation: unsplash("photo-1506126613408-eca07ce68773"),
  healthyBowl: unsplash("photo-1490645935967-10de6ba17061"),
  hair: unsplash("photo-1522337360788-8b13dee7a37e"),
  salon: unsplash("photo-1560066984-138dadb4c035"),
  nails: unsplash("photo-1604654894610-df63bc536371"),
  makeup: unsplash("photo-1487412947147-5cebf100ffc2"),
  facial: unsplash("photo-1570172619644-dfd03ed5d881"),
  stethoscope: unsplash("photo-1576091160550-2173dba999ef"),

  // Logistics & security
  warehouse: unsplash("photo-1586528116311-ad8dd3c8310d"),
  warehouseAisle: unsplash("photo-1553413077-190dd305871c"),
  truck: unsplash("photo-1601584115197-04ecc0da31d7"),
  truckRoad: unsplash("photo-1519003722824-194d4455a60c"),
  movingVan: unsplash("photo-1600518464441-9154a4dea21b"),
  cctvSign: unsplash("photo-1590856029826-c7a73142bbf1"),
  callCentre: unsplash("photo-1626863905121-3b0c0ed7b94c"),

  // Agriculture, industry, marine
  tractorField: unsplash("photo-1574943320219-553eb213f72d"),
  wheatField: unsplash("photo-1500937386664-56d1dfef3854"),
  cornCrop: unsplash("photo-1625246333195-78d9c38ad449"),
  vegetables: unsplash("photo-1464226184884-fa280b87c399"),
  seedlings: unsplash("photo-1530836369250-ef72a3f5cda8"),
  factoryMachinery: unsplash("photo-1513828583688-c52646db42da"),
  automationRig: unsplash("photo-1581091226825-a6a2a5aee158"),
  machineParts: unsplash("photo-1537462715879-360eeb61a0ad"),
  sailboat: unsplash("photo-1540946485063-a40da27545f8"),
  superyacht: unsplash("photo-1569263979104-865ab7cd8d13"),
  yachtMarina: unsplash("photo-1567899378494-47b22a2ae96a"),
  boatAerial: unsplash("photo-1528154291023-a6525fabe5b4"),
  diver: unsplash("photo-1544551763-46a013bb70d5"),

  // Events & lifestyle
  bouquet: unsplash("photo-1519741497674-611481863552"),
  weddingTables: unsplash("photo-1464366400600-7168b8af9bc3"),
  concertCrowd: unsplash("photo-1470229722913-7c0e2dbbafd3"),
  flowersField: unsplash("photo-1490750967868-88aa4486c946"),
  florist: unsplash("photo-1487530811176-3780de880c2d"),
  denim: unsplash("photo-1605518216938-7c31b7b14ad0"),
  sneaker: unsplash("photo-1549298916-b41d501d3772"),
  watch: unsplash("photo-1523170335258-f5ed11844a49"),
  pearls: unsplash("photo-1515562141207-7a88fb7ce338"),

  // Home, auto, construction
  solarField: unsplash("photo-1509391366360-2e959784a276"),
  smartLock: unsplash("photo-1558002038-1055907df827"),
  poolGarden: unsplash("photo-1576013551627-0cc20b96c2a7"),
  sofa: unsplash("photo-1555041469-a586c61ea9bc"),
  armchair: unsplash("photo-1586023492125-27b2c045efd7"),
  sportsCar: unsplash("photo-1492144534655-ae79c964c9d7"),
  sedan: unsplash("photo-1503376780353-7e6692767b70"),
  wrench: unsplash("photo-1619642751034-765dfdf7c58e"),
  engineBay: unsplash("photo-1625047509248-ec889cbff17f"),
  motorcycle: unsplash("photo-1558981806-ec527fa84c39"),
  bicycle: unsplash("photo-1485965120184-e220f721d03e"),
  weldingSparks: unsplash("photo-1504917595217-d4dc5ebe6122"),
  houseExterior: unsplash("photo-1503594384566-461fe158e797"),
  modernFacade: unsplash("photo-1600585154526-990dced4db0d"),
  calmLounge: unsplash("photo-1631679706909-1844bbd07221"),
  sideboard: unsplash("photo-1513694203232-719a280e022f"),
  bedroom: unsplash("photo-1600607687644-c7171b42498f"),
  paintingWall: unsplash("photo-1595814432314-90095f342694"),
  sprayingPlants: unsplash("photo-1581578017093-cd30fce4eeb7"),

  // Lessons
  libraryAisle: unsplash("photo-1427504494785-3a9ca7044f45"),
  studyGroup: unsplash("photo-1522202176988-66273c2fd55f"),
  openNotebook: unsplash("photo-1488998427799-e3362cec87c3"),
  studentLaptop: unsplash("photo-1513258496099-48168024aec0"),
  onlineLesson: unsplash("photo-1516321318423-f06f85e504b3"),
  guitar: unsplash("photo-1510915361894-db8b60106cb1"),
  piano: unsplash("photo-1520523839897-bd0b52f945a0"),
  bookStack: unsplash("photo-1497633762265-9d179a990aa6"),
};

const local = (name: string) => `/images/services/${name}.jpg`;

/** Ordered specific → broad. A name collects candidates from every rule it matches. */
const RULES: Array<[RegExp, string[]]> = [
  // Lessons first, so "Music Lessons" or "Coding & Tech Training" stay lessons
  [/piano/, [p.piano]],
  [/guitar/, [p.guitar]],
  [/music lesson/, [p.piano, p.guitar]],
  [/language/, [p.loveToLearn]],
  [/coding|tech training|online (class|course|lesson|tutor)/, [p.onlineLesson, p.studentLaptop]],
  [/test prep|exam/, [p.bookStack, p.editingPaper]],
  [/tutor|lesson|academic|teach|educat/, [p.studyGroup, stock.classroom, p.libraryAisle, p.openNotebook, p.bookStack]],

  // Writing & marketing
  [/proofread|copy ?edit|(?<!video )(?<!photo )editing/, [p.editingPaper, p.notesPen, p.openBooks]],
  [/translat|language|interpret/, [p.loveToLearn, p.library]],
  [/copywrit|content|blog|ghostwrit|\bscript|writ/, [p.penWriting, p.laptopTyping, p.journal, p.fountainPen, p.notebookCoffee, p.bloggerDesk]],
  [/\bseo\b|search engine/, [p.seoSketches, p.laptopCharts, p.growthGraph]],
  [/social media/, [p.socialApps, p.instagram, p.socialMediaLetters]],
  [/email market|digital market|marketing/, [p.digitalMarketing, p.marketingStrategy, p.laptopStrategy, p.growthGraph]],
  [/public relations|\bpr\b|sales|lead gen/, [p.presentation, p.boardroom]],

  // Programming & tech
  [/\bai\b|artificial|machine learning/, [p.ai, p.robot]],
  [/data scien|data analy|analytic|database/, [p.analyticsDashboard, p.laptopCharts, p.serverRack]],
  [/blockchain|crypto|web3/, [p.blockchain]],
  [/game dev|\bgaming/, [p.gameDev, p.gamepad]],
  [/mobile app|\bios\b|android/, [p.appInHand, p.homeScreen]],
  [/e ?commerce|online store|shopify/, [p.openShop, p.cardReader]],
  [/cyber|information security/, [p.circuitBoard, p.matrix]],
  [/devops|cloud/, [p.serverRack, p.networkCables]],
  [/software testing|app testing|quality assurance|\bqa\b/, [p.codeMonitors, p.codePython]],
  [/software|\bweb\b|website|web develop|frontend|backend|full ?stack|programm|(?:software|web|app) develop|developer/, [p.code, p.codeLaptop, p.codeCss, p.codeDesk, p.codeEditor, p.codePython]],

  // Device repair & IT
  [/it support|network/, [p.networkCables, p.serverRack, p.laptopAndPhone]],
  [/computer|laptop|pc repair/, [p.pcInternals, p.soldering]],
  [/\bphone|smartphone|tablet/, [p.phoneOnDesk, p.soldering]],
  [/cctv|camera install|home security|alarm/, [p.cctvWall, p.smartLock]],
  [/printer/, [p.printer]],

  // Design & creative
  [/\bui\b|\bux\b|product design/, [p.wireframeTablet, p.uxSketch]],
  [/graphic|logo|brand|print design|\bsign/, [p.graphicMonitor, p.tabletDrawing, stock.designPalette, stock.designTools]],
  [/illustrat|\bart\b|drawing/, [p.paintBrush, p.tabletDrawing]],
  [/\b3d\b|render|\bmodel|\banimat/, [p.render3d]],
  [/photo/, [p.vintageCamera, p.dslr]],
  [/video|film/, [p.videoTimeline, p.filming]],
  [/music|audio|sound/, [p.recordingStudio, p.musicRoom]],
  [/voice|podcast/, [p.microphone]],

  // Business & office
  [/\btax/, [p.taxStatement, p.phoneCalculator]],
  [/account|bookkeep|audit/, [p.calculatorForms, p.taxStatement]],
  [/financ/, [stock.finance, p.phoneCalculator]],
  [/legal|\blaw\b|lawyer|attorney|contract draft/, [p.lawLibrary, stock.legal, p.signingPaper]],
  [/data entry|transcri|virtual assist|secretar|admin/, [p.laptopNotes, p.officeDesk, stock.laptopWork]],
  [/customer support|call cent/, [p.callCentre, p.coworkers, p.teamLaptops]],
  [/\bhr\b|human resource|recruit/, [p.businessman, p.suit, p.openOffice]],
  [/consult|coach/, [stock.consultation, p.suit]],
  [/project manag/, [p.teamLaptops, p.openOffice]],
  [/real estate|property/, [p.houseKeys, p.modernFacade]],
  [/insurance/, [stock.handshake, stock.signing]],
  [/facility|office/, [p.officeHallway, p.officeDesk]],

  // Domestic & care
  [/nann|child|babysit/, [p.child, stock.family]],
  [/nursing|caregiv|care ?giver/, [p.nurseVisit, p.doctorWithSenior, p.elderCare]],
  [/elder|senior|aged care/, [p.seniorCouple, p.elderCare, p.holdingHands, p.seniorPortrait]],
  [/cater/, [p.catering, p.fineDining]],
  [/chef|cook/, [stock.chef, stock.homeCooking]],
  [/dog train|obedience/, [p.happyDog, p.dogsPlaying, p.puppy]],
  [/\bpet\b|\bdog|pet groom/, [p.dogsRunning, p.catAndDog, p.dogRunningGrass, p.puppy]],
  [/errand|personal assist/, [stock.checkout, p.laptopNotes]],

  // Health & beauty
  [/massage|\bspa\b/, [p.massageOil, p.massage]],
  [/yoga|meditat/, [p.yoga, p.meditation]],
  [/fitness|personal train|gym/, [p.workout, stock.fitness]],
  [/nutrition|diet/, [p.healthyBowl]],
  [/physio|therap|counsel|health/, [p.stethoscope, p.meditation]],
  [/barber/, [stock.barber, p.salon]],
  [/\bhair|salon/, [p.hair, p.salon]],
  [/\bnail/, [p.nails]],
  [/makeup|beauty/, [p.makeup]],
  [/skin|esthetic|facial/, [p.facial]],

  // Logistics & security
  [/truck|freight|haul/, [p.truck, p.truckRoad]],
  [/warehouse|logistic|storage/, [p.warehouse, p.warehouseAisle]],
  [/moving|mover|relocat/, [p.movingVan]],
  [/courier|deliver/, [stock.delivery, p.truckRoad]],
  [/driv|chauffeur/, [stock.rideDriver, stock.driver]],
  [/secur|guard/, [p.cctvSign, p.smartLock]],

  // Events & lifestyle
  [/wedding/, [p.bouquet, p.weddingTables]],
  [/\bdj\b|entertain|concert|\bband\b/, [p.concertCrowd, stock.concert]],
  [/event|party/, [stock.eventTable, p.weddingTables]],
  [/florist|flower/, [p.florist, p.flowersField]],
  [/tailor|alteration|sewing|fashion/, [p.denim]],
  [/shoe|leather/, [p.sneaker]],
  [/watch/, [p.watch]],
  [/jewel/, [p.pearls]],

  // Home services
  [/plumb|\bpipe/, [local("plumbing"), stock.pipes, unsplash("photo-1585704032915-c3400ca199e7"), stock.bathroom]],
  [/\belectric|wiring/, [local("electrical"), stock.electrician, stock.electricianPortrait]],
  [/hvac|air ?con|cooling|heating/, [local("hvac")]],
  [/landscap|garden|lawn|\btree/, [local("landscaping"), stock.lawn, stock.gardening]],
  [/appliance|fridge|washing machine/, [local("appliance-repair")]],
  [/pest|fumigat/, [local("pest-control"), p.sprayingPlants]],
  [/handyman/, [local("handyman"), stock.tools]],
  [/clean|housekeep|laundry/, [stock.cleaner, stock.vacuum, stock.sprayCleaning]],
  [/solar/, [p.solarField]],
  [/smart home/, [p.smartLock]],
  [/\bpool/, [p.poolGarden]],
  [/upholster|furniture/, [p.sofa, p.armchair]],

  // Agriculture, industry, marine
  [/agricult|farm|\bcrop|livestock|poultry/, [p.tractorField, p.wheatField, p.cornCrop, p.vegetables, p.seedlings]],
  [/manufactur|factory|industrial|production line/, [p.factoryMachinery, p.automationRig, p.machineParts]],
  [/machinery|heavy equipment|generator/, [p.machineParts, stock.tools, p.factoryMachinery]],
  [/marine|boat|yacht|sail/, [p.sailboat, p.yachtMarina, p.superyacht, p.boatAerial]],
  [/diving|scuba/, [p.diver]],

  // Auto
  [/motorcycle/, [p.motorcycle]],
  [/bicycle|bike/, [p.bicycle]],
  [/mechanic|car repair|auto repair|\bengine\b/, [stock.mechanic, p.wrench, p.engineBay]],
  [/\bauto(?!mat)|\bcar\b|vehicle|\btires?\b|\btow(?:ing)?\b/, [p.engineBay, p.sedan, p.sportsCar]],

  // Construction & renovation
  [/paint/, [local("painting"), stock.paintRoller, p.paintingWall]],
  [/\broof/, [stock.roofer, local("roofing")]],
  [/weld/, [p.weldingSparks]],
  [/carpent|wood|cabinet/, [stock.carpenter, stock.kitchenBright]],
  [/mason|\btil(?:e|ing)|floor/, [stock.tiles, stock.constructionSite]],
  [/kitchen|bathroom|remodel|renovat/, [stock.kitchen, stock.bathroom, stock.kitchenBright]],
  [/interior/, [stock.livingRoom, p.calmLounge, p.sideboard, p.bedroom]],
  [/(?<!software |system |cloud |solutions? |data )architect|drafting|civil|structural|building engineer|home inspection|building inspection|property inspection/, [stock.architectPlans, p.houseExterior]],
  [/window|door|glass/, [stock.modernHouse, p.modernFacade]],
  [/construct|contractor|general contract|concrete|drywall|plaster|fenc|demolition|excavat/, [stock.constructionTeam, stock.constructionSite]],
  [/repair|technic|maintenance/, [stock.tools, stock.deviceRepair]],
];

const normalize = (text: string) => text.replace(/-/g, " ").toLowerCase();

/**
 * Every on-topic photo for a category, best match first. Texts are matched
 * one by one in the order given (name before slug), so the name's own photos
 * always rank ahead of anything a secondary text happens to match.
 */
export function categoryPhotoCandidates(...texts: Array<string | undefined | null>): string[] {
  const out: string[] = [];
  for (const text of texts) {
    if (!text) continue;
    const q = normalize(String(text));
    for (const [pattern, photos] of RULES) {
      if (pattern.test(q)) for (const photo of photos) if (!out.includes(photo)) out.push(photo);
    }
  }
  return out;
}

interface PhotoSubject {
  _id: string;
  name: string;
  slug?: string;
  image?: string;
}

/**
 * Picks one photo per category so no photo appears twice: an admin-uploaded
 * image first (unless another category already uses the same file), then the
 * best unused on-topic stock photo. Categories left without an unused relevant
 * photo get `null`, which callers render as an illustrated tile, never a repeat.
 *
 * Categories with the fewest options choose first, so a broad name such as
 * "Software Development" can't take the only photo that fits "QA & Testing".
 */
export function assignUniquePhotos<T extends PhotoSubject>(items: T[]): Map<string, string | null> {
  const used = new Set<string>();
  const result = new Map<string, string | null>();

  const withCandidates = items.map((item, order) => {
    const own = item.image ? getImageUrl(item.image) : null;
    const candidates = [...(own ? [own] : []), ...categoryPhotoCandidates(item.name, item.slug)];
    return { item, order, candidates };
  });

  withCandidates
    .sort((a, b) => a.candidates.length - b.candidates.length || a.order - b.order)
    .forEach(({ item, candidates }) => {
      const photo = candidates.find((c) => !used.has(c)) ?? null;
      if (photo) used.add(photo);
      result.set(item._id, photo);
    });

  return result;
}
