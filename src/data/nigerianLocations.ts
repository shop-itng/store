export interface AreaLocation {
  state: string;
  city: string;
  area: string;
}

export interface StateData {
  state: string;
  zone: string;
  cities: {
    city: string;
    areas: string[];
  }[];
}

export const NIGERIAN_STATES: StateData[] = [
  // --- SOUTH WEST ---
  {
    state: 'Lagos',
    zone: 'South West',
    cities: [
      {
        city: 'Lagos Mainland',
        areas: ['Yaba', 'Akoka', 'Sabo', 'Surulere', 'Ebute Metta', 'Jibowu', 'Bariga', 'Fadeyi', 'Gbagada', 'Anthony Village', 'Maryland'],
      },
      {
        city: 'Ikeja & Environs',
        areas: ['Allen Avenue', 'Opebi', 'Computer Village', 'GRA Ikeja', 'Ogba', 'Agidingbi', 'Alausa', 'Ojodu Berger'],
      },
      {
        city: 'Lagos Island',
        areas: ['Marina', 'Victoria Island (VI)', 'Ikoyi', 'Obalende', 'Onikan', 'Lekki Phase 1', 'Banana Island'],
      },
      {
        city: 'Lekki & Ajah',
        areas: ['Ikate', 'Jakande', 'Chevron', 'VGC', 'Ajah', 'Sangotedo', 'Awoyaya', 'Bogije', 'Epe'],
      },
      {
        city: 'Ikorodu',
        areas: ['Ikorodu Town', 'Agric', 'Benson', 'Ogolonto', 'Laspotech / Ikorodu', 'Igbogbo'],
      },
      {
        city: 'Festac & Ojo',
        areas: ['Festac Town', 'Mile 2', 'Alaba', 'LASU / Ojo', 'Okokomaiko', 'Satellite Town'],
      },
    ],
  },
  {
    state: 'Ogun',
    zone: 'South West',
    cities: [
      {
        city: 'Abeokuta',
        areas: ['Ibara', 'Kuto', 'Pansheke', 'Camp (FUNAAB)', 'Asero', 'Oke-Mosan', 'Adigbe'],
      },
      {
        city: 'Ota',
        areas: ['Covenant / Hebron Area', 'Sango Ota', 'Bells Area', 'Toll Gate', 'Itele'],
      },
      {
        city: 'Sagamu & Remo',
        areas: ['GRA Sagamu', 'Sabo Sagamu', 'Remo High', 'Isale Oko'],
      },
      {
        city: 'Ijebu Ode',
        areas: ['Ijebu Ode Town', 'Molipa', 'TASUED / Ijagun', 'Igbeba'],
      },
    ],
  },
  {
    state: 'Oyo',
    zone: 'South West',
    cities: [
      {
        city: 'Ibadan',
        areas: ['Bodija', 'UI / Agbowo', 'Samonda', 'Dugbe', 'Ring Road', 'Mokola', 'Jericho', 'Eleyele', 'Iwo Road', 'Akobo', 'Oluyole'],
      },
      {
        city: 'Ogbomoso',
        areas: ['Under G (LAUTECH)', 'Caretaker', 'Takie', 'Stadium Area', 'Adenike'],
      },
      {
        city: 'Oyo Town',
        areas: ['Ajayi Crowther Area', 'Owode', 'Akunlemu', 'Isale Oyo'],
      },
    ],
  },
  {
    state: 'Osun',
    zone: 'South West',
    cities: [
      {
        city: 'Osogbo',
        areas: ['Alekuwodo', 'Ogo-Oluwa', 'Oke-Fia', 'Station Road', 'UNIOSUN Area'],
      },
      {
        city: 'Ile-Ife',
        areas: ['OAU Campus Gate', 'Mayfair', 'Asherifa', 'Lagere', 'Ede Road'],
      },
      {
        city: 'Ede',
        areas: ['Federal Poly Area', 'Adeleke Univ Area', 'Akoda', 'Ede Central'],
      },
    ],
  },
  {
    state: 'Ondo',
    zone: 'South West',
    cities: [
      {
        city: 'Akure',
        areas: ['FUTA North Gate', 'FUTA South Gate', 'Alagbaka GRA', 'Ijapo Estate', 'Oba Adesida Road', 'Oja Oba'],
      },
      {
        city: 'Ondo Town',
        areas: ['UNIMED Area', 'Yaba Ondo', 'Bagbe', 'Ondo Central'],
      },
    ],
  },
  {
    state: 'Ekiti',
    zone: 'South West',
    cities: [
      {
        city: 'Ado-Ekiti',
        areas: ['EKSU Campus Gate', 'Fajuyi Park', 'GRA Ado', 'Basiri', 'Ajilosun', 'Similoluwa'],
      },
      {
        city: 'Ikere-Ekiti',
        areas: ['College of Education Area', 'Ugele', 'Ikere Central'],
      },
      {
        city: 'Oye-Ekiti',
        areas: ['FUOYE Campus Area', 'Oye Central', 'Ilumoba'],
      },
    ],
  },

  // --- FEDERAL CAPITAL TERRITORY (FCT) ---
  {
    state: 'Abuja (FCT)',
    zone: 'North Central',
    cities: [
      {
        city: 'Abuja Central',
        areas: ['Wuse 2', 'Wuse 1', 'Maitama', 'Garki 1', 'Garki 2', 'Asokoro', 'Utako', 'Jabi', 'Central Business District'],
      },
      {
        city: 'Gwarinpa & Dawaki',
        areas: ['Gwarinpa 1st Ave', 'Gwarinpa 3rd Ave', 'Dawaki', 'Galadimawa', 'Lokogoma', 'Kado'],
      },
      {
        city: 'Kubwa & Dutse',
        areas: ['Kubwa Phase 4', 'Kubwa Federal Housing', 'Dutse Alhaji', 'Bwari / Veritas Univ', 'Ushafa'],
      },
      {
        city: 'Lugbe & Airport Road',
        areas: ['Lugbe Federal Housing', 'Pyakasa', 'TradeMore Estate', 'Airport Road Hub'],
      },
    ],
  },

  // --- NORTH CENTRAL ---
  {
    state: 'Kwara',
    zone: 'North Central',
    cities: [
      {
        city: 'Ilorin',
        areas: ['Tanke (Unilorin)', 'Fate Road', 'GRA Ilorin', 'Tipper Garage', 'Post Office', 'Gaa Akanbi', 'Taiwo Road'],
      },
      {
        city: 'Offa & Malete',
        areas: ['KWASU / Malete Area', 'Offa Poly Area', 'Olofa Way'],
      },
    ],
  },
  {
    state: 'Kogi',
    zone: 'North Central',
    cities: [
      {
        city: 'Lokoja',
        areas: ['Federal Poly Area', 'GRA Lokoja', 'Ganaja Village', 'Kogi State Univ / Anyigba', 'Paparanda'],
      },
    ],
  },
  {
    state: 'Benue',
    zone: 'North Central',
    cities: [
      {
        city: 'Makurdi',
        areas: ['BSU Campus Area', 'High Level', 'Wurukum', 'North Bank', 'Federal Univ of Agriculture'],
      },
    ],
  },
  {
    state: 'Nasarawa',
    zone: 'North Central',
    cities: [
      {
        city: 'Lafia & Keffi',
        areas: ['Keffi (NSUK Area)', 'Lafia GRA', 'Federal Poly Nasarawa', 'Keffi Central'],
      },
    ],
  },
  {
    state: 'Niger',
    zone: 'North Central',
    cities: [
      {
        city: 'Minna & Suleja',
        areas: ['FUT Minna (Gidan Kwano)', 'FUT Minna (Bosso)', 'Tunga', 'Suleja Main Market', 'GRA Minna'],
      },
    ],
  },
  {
    state: 'Plateau',
    zone: 'North Central',
    cities: [
      {
        city: 'Jos',
        areas: ['Unijos (Naraguta)', 'Unijos (Bauchi Road)', 'Rayfield', 'Terminus', 'Bukuru', 'Tudun Wada'],
      },
    ],
  },

  // --- SOUTH SOUTH ---
  {
    state: 'Rivers',
    zone: 'South South',
    cities: [
      {
        city: 'Port Harcourt',
        areas: ['GRA Phase 2', 'D/Line', 'Peter Odili Road', 'Choba (Uniport)', 'Rumuokoro', 'Woji', 'Old GRA', 'Trans-Amadi', 'Ada George'],
      },
    ],
  },
  {
    state: 'Edo',
    zone: 'South South',
    cities: [
      {
        city: 'Benin City',
        areas: ['Ugbowo (Uniben)', 'GRA Benin', 'Ring Road', 'Airport Road', 'Ekenwan (Uniben Gate)', 'New Benin', 'Ekpoma (AAU)'],
      },
    ],
  },
  {
    state: 'Delta',
    zone: 'South South',
    cities: [
      {
        city: 'Asaba',
        areas: ['Okpanam Road', 'Nnebisi Road', 'Cable Point', 'GRA Asaba', 'Anwai (DELSU)'],
      },
      {
        city: 'Warri & Abraka',
        areas: ['DELSU Abraka', 'Effurun', 'GRA Warri', 'Airport Road Warri', 'Enerhen', 'PTI Area'],
      },
    ],
  },
  {
    state: 'Akwa Ibom',
    zone: 'South South',
    cities: [
      {
        city: 'Uyo',
        areas: ['Uniuyo Town Campus', 'Uniuyo Permanent Site', 'Ewet Housing Estate', 'Ikot Ekpene Road', 'Oron Road', 'Shelter Afrique'],
      },
    ],
  },
  {
    state: 'Cross River',
    zone: 'South South',
    cities: [
      {
        city: 'Calabar',
        areas: ['Unical Campus Area', 'Marian Road', 'State Housing', 'Murtala Mohammed Way', 'Goldie Street'],
      },
    ],
  },
  {
    state: 'Bayelsa',
    zone: 'South South',
    cities: [
      {
        city: 'Yenagoa & Amassoma',
        areas: ['NDU (Amassoma)', 'Kpansia', 'Amarata', 'Swali', 'Oxbow Lake Area'],
      },
    ],
  },

  // --- SOUTH EAST ---
  {
    state: 'Enugu',
    zone: 'South East',
    cities: [
      {
        city: 'Enugu City',
        areas: ['Independence Layout', 'New Haven', 'Ogui Road', 'Trans-Ekulu', 'Abakpa', 'ESUT Area', 'Coal Camp'],
      },
      {
        city: 'Nsukka',
        areas: ['UNN Campus Area', 'Ofulonu', 'Total Roundabout', 'Aku Road', 'University Market'],
      },
    ],
  },
  {
    state: 'Anambra',
    zone: 'South East',
    cities: [
      {
        city: 'Awka',
        areas: ['Aroma Junction', 'Ifite (UNIZIK)', 'Temp Site', 'Club Road', 'Okpuno'],
      },
      {
        city: 'Onitsha',
        areas: ['GRA Onitsha', 'Upper Iweka', 'Main Market Area', '3-3 Area', 'Awka Road'],
      },
      {
        city: 'Nnewi',
        areas: ['Otolo', 'Umudim', 'Nnewi-Ozubulu Road', 'Nkwo Nnewi'],
      },
    ],
  },
  {
    state: 'Imo',
    zone: 'South East',
    cities: [
      {
        city: 'Owerri',
        areas: ['FUTO (Ihiagwa)', 'IMSU Gate Area', 'Aladinma', 'Ikenegbu', 'Tetlow Road', 'World Bank Estate'],
      },
    ],
  },
  {
    state: 'Abia',
    zone: 'South East',
    cities: [
      {
        city: 'Umuahia',
        areas: ['MOUAU / Umudike', 'GRA Umuahia', 'Bank Road', 'Isi Gate'],
      },
      {
        city: 'Aba',
        areas: ['Ariaria Market Area', 'Faulks Road', 'Abayi', 'GRA Aba'],
      },
    ],
  },
  {
    state: 'Ebonyi',
    zone: 'South East',
    cities: [
      {
        city: 'Abakaliki',
        areas: ['EBSU Perm Site', 'Water Works Road', 'Mile 50', 'Ogoja Road', 'Kpirikpiri'],
      },
    ],
  },

  // --- NORTH WEST ---
  {
    state: 'Kano',
    zone: 'North West',
    cities: [
      {
        city: 'Kano City',
        areas: ['BUK Old Site', 'BUK New Site', 'Nassarawa GRA', 'Bompai', 'Sabon Gari', 'Fagge', 'Kano State Poly Area'],
      },
    ],
  },
  {
    state: 'Kaduna',
    zone: 'North West',
    cities: [
      {
        city: 'Kaduna City',
        areas: ['Barnawa', 'Malali', 'Kaduna South', 'GRA Kaduna', 'KASU Area', 'Tudun Wada'],
      },
      {
        city: 'Zaria',
        areas: ['Samaru (ABU)', 'Kongo (ABU)', 'Sabon Gari Zaria', 'PZ Area'],
      },
    ],
  },
  {
    state: 'Katsina',
    zone: 'North West',
    cities: [
      {
        city: 'Katsina City',
        areas: ['UMYU Area', 'Federal Poly Daura Area', 'GRA Katsina', 'Kofar Kaura'],
      },
    ],
  },
  {
    state: 'Sokoto',
    zone: 'North West',
    cities: [
      {
        city: 'Sokoto City',
        areas: ['UDUS (Permanent Site)', 'UDUS (Town Campus)', 'GRA Sokoto', 'Runjin Sambo'],
      },
    ],
  },
  {
    state: 'Kebbi',
    zone: 'North West',
    cities: [
      {
        city: 'Birnin Kebbi',
        areas: ['FUKebbi Area', 'GRA Birnin Kebbi', 'Haliru Abdu Secretariat Area'],
      },
    ],
  },
  {
    state: 'Jigawa',
    zone: 'North West',
    cities: [
      {
        city: 'Dutse',
        areas: ['Federal Univ Dutse (FUD)', 'GRA Dutse', 'Kiyawa Road'],
      },
    ],
  },
  {
    state: 'Zamfara',
    zone: 'North West',
    cities: [
      {
        city: 'Gusau',
        areas: ['Federal Univ Gusau Area', 'GRA Gusau', 'Canteen Area'],
      },
    ],
  },

  // --- NORTH EAST ---
  {
    state: 'Bauchi',
    zone: 'North East',
    cities: [
      {
        city: 'Bauchi City',
        areas: ['ATBU (Yelwa)', 'ATBU (Gubi)', 'Federal Poly Bauchi', 'GRA Bauchi'],
      },
    ],
  },
  {
    state: 'Borno',
    zone: 'North East',
    cities: [
      {
        city: 'Maiduguri',
        areas: ['UNIMAID Campus Area', 'Post Office Area', 'GRA Maiduguri', 'Baga Road'],
      },
    ],
  },
  {
    state: 'Adamawa',
    zone: 'North East',
    cities: [
      {
        city: 'Yola & Mubi',
        areas: ['MAUTECH Area', 'AUN Area', 'Jimeta Main Market', 'Mubi Central'],
      },
    ],
  },
  {
    state: 'Gombe',
    zone: 'North East',
    cities: [
      {
        city: 'Gombe City',
        areas: ['Gombe State Univ Area', 'Federal Univ Kashere', 'GRA Gombe'],
      },
    ],
  },
  {
    state: 'Taraba',
    zone: 'North East',
    cities: [
      {
        city: 'Jalingo',
        areas: ['Taraba State Univ Area', 'Federal Univ Wukari', 'GRA Jalingo'],
      },
    ],
  },
  {
    state: 'Yobe',
    zone: 'North East',
    cities: [
      {
        city: 'Damaturu & Potiskum',
        areas: ['Yobe State Univ Area', 'Federal Poly Damaturu', 'Potiskum Central'],
      },
    ],
  },
];

/**
 * Calculates delivery cost between two locations:
 * - Same area: ₦300 (or free local pickup spot)
 * - Same city, different area: ₦800 (local dispatch)
 * - Same state, different city: ₦1,500
 * - Different states: ₦2,500 (interstate)
 */
export function calculateDeliveryFee(
  sellerLoc: { state: string; city: string; area: string },
  buyerLoc?: { state: string; city: string; area: string } | null
): { fee: number; method: string } {
  if (!buyerLoc || !buyerLoc.area) {
    return { fee: 500, method: 'Standard Delivery' };
  }

  if (sellerLoc.state.toLowerCase() === buyerLoc.state.toLowerCase()) {
    if (sellerLoc.city.toLowerCase() === buyerLoc.city.toLowerCase()) {
      if (sellerLoc.area.toLowerCase() === buyerLoc.area.toLowerCase()) {
        return { fee: 300, method: `Same Area (${sellerLoc.area}) pickup` };
      }
      return { fee: 800, method: `Within ${sellerLoc.city} dispatch` };
    }
    return { fee: 1500, method: `Intra-${sellerLoc.state} delivery` };
  }

  return { fee: 2500, method: `Interstate (${sellerLoc.state} to ${buyerLoc.state})` };
}

export type NigerianUniversityType = 'Federal' | 'State' | 'Private';

export interface NigerianUniversity {
  name: string;
  shortName: string;
  type: NigerianUniversityType;
  state: string;
  city: string;
  aliases?: string[];
}

export const ALL_LOCATIONS_FILTER = 'All Locations';
export const CUSTOM_LOCATION_OPTION = '__OTHER_CUSTOM__';

export function isAllLocationsFilter(value?: string | null): boolean {
  if (!value) return true;
  const v = value.trim().toLowerCase();
  return !v || v === 'all' || v === 'all campuses' || v === 'all locations';
}

export function formatLocationLabel(parts: Array<string | undefined | null>, separator = ' · '): string {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of parts) {
    const val = (raw || '').trim();
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(val);
  }
  return clean.join(separator);
}

/**
 * Comprehensive directory of NUC-approved Federal, State, and Private universities in Nigeria.
 * Preserves legacy Shop It campus labels (e.g. "UNILAG (Akoka)", "Covenant Univ") as primary or alias matches.
 */
export const NIGERIAN_UNIVERSITIES: NigerianUniversity[] = [
  // --- FEDERAL UNIVERSITIES ---
  { name: 'University of Lagos', shortName: 'UNILAG (Akoka)', type: 'Federal', state: 'Lagos', city: 'Lagos Mainland', aliases: ['UNILAG', 'Akoka'] },
  { name: 'University of Ibadan', shortName: 'UI (Ibadan)', type: 'Federal', state: 'Oyo', city: 'Ibadan', aliases: ['UI', 'Unibadan'] },
  { name: 'Obafemi Awolowo University', shortName: 'OAU (Ile-Ife)', type: 'Federal', state: 'Osun', city: 'Ile-Ife', aliases: ['OAU', 'Great Ife'] },
  { name: 'University of Nigeria, Nsukka', shortName: 'UNN (Nsukka)', type: 'Federal', state: 'Enugu', city: 'Nsukka', aliases: ['UNN'] },
  { name: 'Ahmadu Bello University', shortName: 'ABU (Zaria)', type: 'Federal', state: 'Kaduna', city: 'Zaria', aliases: ['ABU', 'Zaria'] },
  { name: 'University of Ilorin', shortName: 'UNILORIN', type: 'Federal', state: 'Kwara', city: 'Ilorin', aliases: ['Unilorin', 'Better by Far'] },
  { name: 'Federal University of Technology, Akure', shortName: 'FUTA (Akure)', type: 'Federal', state: 'Ondo', city: 'Akure', aliases: ['FUTA'] },
  { name: 'University of Benin', shortName: 'UNIBEN', type: 'Federal', state: 'Edo', city: 'Benin City', aliases: ['Uniben', 'Ugbowo'] },
  { name: 'University of Port Harcourt', shortName: 'UNIPORT', type: 'Federal', state: 'Rivers', city: 'Port Harcourt', aliases: ['Uniport', 'Choba'] },
  { name: 'Nnamdi Azikiwe University', shortName: 'UNIZIK (Awka)', type: 'Federal', state: 'Anambra', city: 'Awka', aliases: ['UNIZIK', 'NAU'] },
  { name: 'University of Calabar', shortName: 'UNICAL', type: 'Federal', state: 'Cross River', city: 'Calabar', aliases: ['Unical'] },
  { name: 'University of Uyo', shortName: 'UNIUYO', type: 'Federal', state: 'Akwa Ibom', city: 'Uyo', aliases: ['Uniuyo'] },
  { name: 'University of Jos', shortName: 'UNIJOS', type: 'Federal', state: 'Plateau', city: 'Jos', aliases: ['Unijos'] },
  { name: 'University of Maiduguri', shortName: 'UNIMAID', type: 'Federal', state: 'Borno', city: 'Maiduguri', aliases: ['Unimaid'] },
  { name: 'Bayero University, Kano', shortName: 'BUK (Kano)', type: 'Federal', state: 'Kano', city: 'Kano City', aliases: ['BUK'] },
  { name: 'Usmanu Danfodiyo University, Sokoto', shortName: 'UDUSOK', type: 'Federal', state: 'Sokoto', city: 'Sokoto City', aliases: ['UDUS'] },
  { name: 'University of Abuja', shortName: 'UNIABUJA', type: 'Federal', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['Uniabuja', 'Gwagwalada'] },
  { name: 'Federal University of Technology, Minna', shortName: 'FUTMINNA', type: 'Federal', state: 'Niger', city: 'Minna & Suleja', aliases: ['FUT Minna'] },
  { name: 'Federal University of Technology, Owerri', shortName: 'FUTO', type: 'Federal', state: 'Imo', city: 'Owerri', aliases: ['FUTO', 'Ihiagwa'] },
  { name: 'Federal University of Agriculture, Abeokuta', shortName: 'FUNAAB', type: 'Federal', state: 'Ogun', city: 'Abeokuta', aliases: ['FUNAAB', 'UNAAB'] },
  { name: 'Abubakar Tafawa Balewa University', shortName: 'ATBU (Bauchi)', type: 'Federal', state: 'Bauchi', city: 'Bauchi City', aliases: ['ATBU'] },
  { name: 'Modibbo Adama University, Yola', shortName: 'MAU (Yola)', type: 'Federal', state: 'Adamawa', city: 'Yola & Mubi', aliases: ['MAUTECH'] },
  { name: 'Michael Okpara University of Agriculture, Umudike', shortName: 'MOUAU', type: 'Federal', state: 'Abia', city: 'Umuahia', aliases: ['MOUAU', 'Umudike'] },
  { name: 'Joseph Sarwuan Tarka University, Makurdi', shortName: 'JOSTUM (Makurdi)', type: 'Federal', state: 'Benue', city: 'Makurdi', aliases: ['FUAM', 'UAM'] },
  { name: 'Federal University, Oye-Ekiti', shortName: 'FUOYE', type: 'Federal', state: 'Ekiti', city: 'Oye-Ekiti', aliases: ['FUOYE'] },
  { name: 'Federal University, Otuoke', shortName: 'FUOTUOKE', type: 'Federal', state: 'Bayelsa', city: 'Yenagoa & Amassoma', aliases: ['FUO'] },
  { name: 'Federal University, Lafia', shortName: 'FULAFIA', type: 'Federal', state: 'Nasarawa', city: 'Lafia & Keffi', aliases: ['FULafia'] },
  { name: 'Federal University, Lokoja', shortName: 'FULOKOJA', type: 'Federal', state: 'Kogi', city: 'Lokoja', aliases: ['FUL'] },
  { name: 'Federal University, Dutse', shortName: 'FUD (Dutse)', type: 'Federal', state: 'Jigawa', city: 'Dutse', aliases: ['FUD'] },
  { name: 'Federal University, Dutsin-Ma', shortName: 'FUDMA', type: 'Federal', state: 'Katsina', city: 'Katsina City', aliases: ['FUDMA'] },
  { name: 'Federal University, Kashere', shortName: 'FUKASHERE', type: 'Federal', state: 'Gombe', city: 'Gombe City', aliases: ['FUK'] },
  { name: 'Federal University, Wukari', shortName: 'FUWUKARI', type: 'Federal', state: 'Taraba', city: 'Jalingo', aliases: ['FUW'] },
  { name: 'Federal University, Gusau', shortName: 'FUGUS', type: 'Federal', state: 'Zamfara', city: 'Gusau', aliases: ['FUGUS'] },
  { name: 'Federal University, Birnin Kebbi', shortName: 'FUBK', type: 'Federal', state: 'Kebbi', city: 'Birnin Kebbi', aliases: ['FUBK'] },
  { name: 'Federal University, Gashua', shortName: 'FUGASHUA', type: 'Federal', state: 'Yobe', city: 'Damaturu & Potiskum', aliases: ['FUGA'] },
  { name: 'Alex Ekwueme Federal University, Ndufu-Alike', shortName: 'AE-FUNAI', type: 'Federal', state: 'Ebonyi', city: 'Abakaliki', aliases: ['FUNAI'] },
  { name: 'Federal University of Petroleum Resources, Effurun', shortName: 'FUPRE', type: 'Federal', state: 'Delta', city: 'Warri & Abraka', aliases: ['FUPRE'] },
  { name: 'National Open University of Nigeria', shortName: 'NOUN', type: 'Federal', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['NOUN'] },
  { name: 'Nigerian Defence Academy', shortName: 'NDA (Kaduna)', type: 'Federal', state: 'Kaduna', city: 'Kaduna City', aliases: ['NDA'] },
  { name: 'Nigeria Police Academy, Wudil', shortName: 'POLAC (Wudil)', type: 'Federal', state: 'Kano', city: 'Kano City', aliases: ['POLAC'] },
  { name: 'Nigerian Maritime University, Okerenkoko', shortName: 'NMU', type: 'Federal', state: 'Delta', city: 'Warri & Abraka', aliases: ['NMU'] },
  { name: 'Air Force Institute of Technology, Kaduna', shortName: 'AFIT (Kaduna)', type: 'Federal', state: 'Kaduna', city: 'Kaduna City', aliases: ['AFIT'] },
  { name: 'Nigerian Army University, Biu', shortName: 'NAUB (Biu)', type: 'Federal', state: 'Borno', city: 'Maiduguri', aliases: ['NAUB'] },
  { name: 'Federal University of Health Sciences, Otukpo', shortName: 'FUHSO', type: 'Federal', state: 'Benue', city: 'Makurdi', aliases: ['FUHSO'] },
  { name: 'Federal University of Health Sciences, Azare', shortName: 'FUHSA', type: 'Federal', state: 'Bauchi', city: 'Bauchi City', aliases: ['FUHSA'] },
  { name: 'Federal University of Health Sciences, Ila-Orangun', shortName: 'FUHSI', type: 'Federal', state: 'Osun', city: 'Osogbo', aliases: ['FUHSI'] },
  { name: 'Federal University of Technology, Babura', shortName: 'FUTB (Babura)', type: 'Federal', state: 'Jigawa', city: 'Dutse', aliases: ['FUTB'] },
  { name: 'Federal University of Technology, Ikot Abasi', shortName: 'FUTIA', type: 'Federal', state: 'Akwa Ibom', city: 'Uyo', aliases: ['FUTIA'] },
  { name: 'Federal University of Agriculture, Zuru', shortName: 'FUAZ', type: 'Federal', state: 'Kebbi', city: 'Birnin Kebbi', aliases: ['FUAZ'] },
  { name: 'Federal University of Agriculture, Bassambiri', shortName: 'FUAB', type: 'Federal', state: 'Bayelsa', city: 'Yenagoa & Amassoma' },
  { name: 'Federal University of Transportation, Daura', shortName: 'FUTD (Daura)', type: 'Federal', state: 'Katsina', city: 'Katsina City' },
  { name: 'David Umahi Federal University of Health Sciences', shortName: 'DUFUHS (Uburu)', type: 'Federal', state: 'Ebonyi', city: 'Abakaliki' },
  { name: 'Admiralty University of Nigeria', shortName: 'ADUN (Ibusa)', type: 'Federal', state: 'Delta', city: 'Asaba', aliases: ['ADUN'] },
  { name: 'Federal University of Medicine and Medical Sciences, Abeokuta', shortName: 'FUMMSA', type: 'Federal', state: 'Ogun', city: 'Abeokuta' },
  { name: 'Federal University of Environment and Technology, Koroma/Tai', shortName: 'FUET (Ogoni)', type: 'Federal', state: 'Rivers', city: 'Port Harcourt' },
  { name: 'Federal University of Agriculture and Development Studies, Iragbiji', shortName: 'FUADSI', type: 'Federal', state: 'Osun', city: 'Osogbo' },
  { name: 'Federal University of Technology and Environmental Sciences, Iyin-Ekiti', shortName: 'FUTES (Iyin)', type: 'Federal', state: 'Ekiti', city: 'Ado-Ekiti' },
  { name: 'Alvan Ikoku Federal University of Education', shortName: 'AIFUE (Owerri)', type: 'Federal', state: 'Imo', city: 'Owerri', aliases: ['Alvan Ikoku'] },
  { name: 'Adeyemi Federal University of Education', shortName: 'AFUED (Ondo)', type: 'Federal', state: 'Ondo', city: 'Ondo Town', aliases: ['ACE Ondo'] },
  { name: 'Federal University of Education, Zaria', shortName: 'FUEZ (Zaria)', type: 'Federal', state: 'Kaduna', city: 'Zaria' },
  { name: 'Federal University of Education, Kano', shortName: 'FUEK (Kano)', type: 'Federal', state: 'Kano', city: 'Kano City' },
  { name: 'Federal University of Education, Pankshin', shortName: 'FUEP (Pankshin)', type: 'Federal', state: 'Plateau', city: 'Jos' },
  { name: 'Tai Solarin Federal University of Education', shortName: 'TASFUED (Ijagun)', type: 'Federal', state: 'Ogun', city: 'Ijebu Ode', aliases: ['TASUED'] },

  // --- STATE UNIVERSITIES ---
  { name: 'Lagos State University', shortName: 'LASU (Ojo)', type: 'State', state: 'Lagos', city: 'Festac & Ojo', aliases: ['LASU'] },
  { name: 'Lagos State University of Science and Technology', shortName: 'LASUSTECH (Ikorodu)', type: 'State', state: 'Lagos', city: 'Ikorodu', aliases: ['LASPOTECH', 'LASUSTECH'] },
  { name: 'Lagos State University of Education', shortName: 'LASUED (Ijanikin)', type: 'State', state: 'Lagos', city: 'Festac & Ojo', aliases: ['LASUED'] },
  { name: 'Olabisi Onabanjo University', shortName: 'OOU (Ago-Iwoye)', type: 'State', state: 'Ogun', city: 'Ijebu Ode', aliases: ['OOU'] },
  { name: 'Tai Solarin University of Education', shortName: 'TASUED (Ijagun)', type: 'State', state: 'Ogun', city: 'Ijebu Ode', aliases: ['TASUED'] },
  { name: 'Ladoke Akintola University of Technology', shortName: 'LAUTECH (Ogbomoso)', type: 'State', state: 'Oyo', city: 'Ogbomoso', aliases: ['LAUTECH'] },
  { name: 'Abiola Ajimobi Technical University', shortName: 'Tech-U (Ibadan)', type: 'State', state: 'Oyo', city: 'Ibadan', aliases: ['First Technical University'] },
  { name: 'Emmanuel Alayande University of Education', shortName: 'EAUED (Oyo)', type: 'State', state: 'Oyo', city: 'Oyo Town' },
  { name: 'Osun State University', shortName: 'UNIOSUN', type: 'State', state: 'Osun', city: 'Osogbo', aliases: ['UNIOSUN'] },
  { name: 'University of Ilesa', shortName: 'UNILESA', type: 'State', state: 'Osun', city: 'Osogbo', aliases: ['UNILESA'] },
  { name: 'Adekunle Ajasin University, Akungba-Akoko', shortName: 'AAUA', type: 'State', state: 'Ondo', city: 'Akure', aliases: ['AAUA'] },
  { name: 'Olusegun Agagu University of Science and Technology', shortName: 'OAUSTECH (Okitipupa)', type: 'State', state: 'Ondo', city: 'Ondo Town', aliases: ['OSUSTECH'] },
  { name: 'University of Medical Sciences, Ondo', shortName: 'UNIMED (Ondo)', type: 'State', state: 'Ondo', city: 'Ondo Town', aliases: ['UNIMED'] },
  { name: 'Ekiti State University', shortName: 'EKSU (Ado-Ekiti)', type: 'State', state: 'Ekiti', city: 'Ado-Ekiti', aliases: ['EKSU'] },
  { name: 'Bamidele Olumilua University of Education, Science and Technology', shortName: 'BOUESTI (Ikere)', type: 'State', state: 'Ekiti', city: 'Ikere-Ekiti', aliases: ['BOUESTI'] },
  { name: 'Kwara State University', shortName: 'KWASU (Malete)', type: 'State', state: 'Kwara', city: 'Offa & Malete', aliases: ['KWASU'] },
  { name: 'Kwara State University of Education', shortName: 'KWASUED (Ilorin)', type: 'State', state: 'Kwara', city: 'Ilorin' },
  { name: 'Prince Abubakar Audu University', shortName: 'PAAU (Anyigba)', type: 'State', state: 'Kogi', city: 'Lokoja', aliases: ['KSU', 'Kogi State University'] },
  { name: 'Confluence University of Science and Technology', shortName: 'CUSTECH (Osara)', type: 'State', state: 'Kogi', city: 'Lokoja', aliases: ['CUSTECH'] },
  { name: 'Kogi State University, Kabba', shortName: 'KSUK (Kabba)', type: 'State', state: 'Kogi', city: 'Lokoja' },
  { name: 'Rev. Fr. Moses Orshio Adasu University (Benue State University)', shortName: 'BSU (Makurdi)', type: 'State', state: 'Benue', city: 'Makurdi', aliases: ['BSU'] },
  { name: 'Nasarawa State University, Keffi', shortName: 'NSUK (Keffi)', type: 'State', state: 'Nasarawa', city: 'Lafia & Keffi', aliases: ['NSUK'] },
  { name: 'Ibrahim Badamasi Babangida University', shortName: 'IBBU (Lapai)', type: 'State', state: 'Niger', city: 'Minna & Suleja', aliases: ['IBBU'] },
  { name: 'Abdulkadir Kure University, Minna', shortName: 'AKUM (Minna)', type: 'State', state: 'Niger', city: 'Minna & Suleja' },
  { name: 'Plateau State University, Bokkos', shortName: 'PLASU (Bokkos)', type: 'State', state: 'Plateau', city: 'Jos', aliases: ['PLASU'] },
  { name: 'Rivers State University', shortName: 'RSU (Port Harcourt)', type: 'State', state: 'Rivers', city: 'Port Harcourt', aliases: ['RSU', 'UST'] },
  { name: 'Ignatius Ajuru University of Education', shortName: 'IAUE (Rumuolumeni)', type: 'State', state: 'Rivers', city: 'Port Harcourt', aliases: ['IAUE'] },
  { name: 'Ambrose Alli University', shortName: 'AAU (Ekpoma)', type: 'State', state: 'Edo', city: 'Benin City', aliases: ['AAU'] },
  { name: 'Edo State University, Uzairue', shortName: 'EDSU (Uzairue)', type: 'State', state: 'Edo', city: 'Benin City', aliases: ['EDSU'] },
  { name: 'Delta State University, Abraka', shortName: 'DELSU (Abraka)', type: 'State', state: 'Delta', city: 'Warri & Abraka', aliases: ['DELSU'] },
  { name: 'Dennis Osadebay University', shortName: 'DOU (Anwai)', type: 'State', state: 'Delta', city: 'Asaba', aliases: ['DOU'] },
  { name: 'Delta State University of Science and Technology', shortName: 'DSUST (Ozoro)', type: 'State', state: 'Delta', city: 'Warri & Abraka', aliases: ['DSUST'] },
  { name: 'University of Delta, Agbor', shortName: 'UNIDEL (Agbor)', type: 'State', state: 'Delta', city: 'Asaba', aliases: ['UNIDEL'] },
  { name: 'Akwa Ibom State University', shortName: 'AKSU', type: 'State', state: 'Akwa Ibom', city: 'Uyo', aliases: ['AKSU'] },
  { name: 'University of Cross River State', shortName: 'UNICROSS (Calabar)', type: 'State', state: 'Cross River', city: 'Calabar', aliases: ['CRUTECH', 'UNICROSS'] },
  { name: 'Niger Delta University', shortName: 'NDU (Amassoma)', type: 'State', state: 'Bayelsa', city: 'Yenagoa & Amassoma', aliases: ['NDU'] },
  { name: 'Bayelsa Medical University', shortName: 'BMU (Yenagoa)', type: 'State', state: 'Bayelsa', city: 'Yenagoa & Amassoma', aliases: ['BMU'] },
  { name: 'University of Africa, Toru-Orua', shortName: 'UAT (Toru-Orua)', type: 'State', state: 'Bayelsa', city: 'Yenagoa & Amassoma', aliases: ['UAT'] },
  { name: 'Enugu State University of Science and Technology', shortName: 'ESUT', type: 'State', state: 'Enugu', city: 'Enugu City', aliases: ['ESUT'] },
  { name: 'State University of Medical and Applied Sciences', shortName: 'SUMAS (Igbo-Eno)', type: 'State', state: 'Enugu', city: 'Nsukka', aliases: ['SUMAS'] },
  { name: 'Chukwuemeka Odumegwu Ojukwu University', shortName: 'COOU (Igbariam)', type: 'State', state: 'Anambra', city: 'Awka', aliases: ['COOU', 'ANSU'] },
  { name: 'Imo State University', shortName: 'IMSU (Owerri)', type: 'State', state: 'Imo', city: 'Owerri', aliases: ['IMSU'] },
  { name: 'Kingsley Ozumba Mbadiwe University', shortName: 'KOMU (Ideato)', type: 'State', state: 'Imo', city: 'Owerri', aliases: ['KOMU'] },
  { name: 'University of Agriculture and Environmental Sciences', shortName: 'UAES (Umuagwo)', type: 'State', state: 'Imo', city: 'Owerri', aliases: ['UAES'] },
  { name: 'Abia State University, Uturu', shortName: 'ABSU (Uturu)', type: 'State', state: 'Abia', city: 'Umuahia', aliases: ['ABSU'] },
  { name: 'Ebonyi State University', shortName: 'EBSU (Abakaliki)', type: 'State', state: 'Ebonyi', city: 'Abakaliki', aliases: ['EBSU'] },
  { name: 'Aliko Dangote University of Science and Technology', shortName: 'ADUSTECH (Wudil)', type: 'State', state: 'Kano', city: 'Kano City', aliases: ['KUST'] },
  { name: 'Yusuf Maitama Sule University, Kano', shortName: 'YUMSUK (Kano)', type: 'State', state: 'Kano', city: 'Kano City', aliases: ['NWU'] },
  { name: 'Sa’adatu Rimi University of Education', shortName: 'SRCOE / SRUE (Kano)', type: 'State', state: 'Kano', city: 'Kano City' },
  { name: 'Kaduna State University', shortName: 'KASU (Kaduna)', type: 'State', state: 'Kaduna', city: 'Kaduna City', aliases: ['KASU'] },
  { name: 'Umaru Musa Yar’adua University', shortName: 'UMYU (Katsina)', type: 'State', state: 'Katsina', city: 'Katsina City', aliases: ['UMYU'] },
  { name: 'Sokoto State University', shortName: 'SSU (Sokoto)', type: 'State', state: 'Sokoto', city: 'Sokoto City', aliases: ['SSU'] },
  { name: 'Shehu Shagari University of Education, Sokoto', shortName: 'SSUES (Sokoto)', type: 'State', state: 'Sokoto', city: 'Sokoto City' },
  { name: 'Kebbi State University of Science and Technology', shortName: 'KSUSTA (Aliero)', type: 'State', state: 'Kebbi', city: 'Birnin Kebbi', aliases: ['KSUSTA'] },
  { name: 'Sule Lamido University', shortName: 'SLU (Kafin Hausa)', type: 'State', state: 'Jigawa', city: 'Dutse', aliases: ['SLU'] },
  { name: 'Zamfara State University, Talata Mafara', shortName: 'ZAMSUT', type: 'State', state: 'Zamfara', city: 'Gusau', aliases: ['ZAMSUT'] },
  { name: 'Sa’adu Zungur University (Bauchi State University)', shortName: 'SAZU (Gadau)', type: 'State', state: 'Bauchi', city: 'Bauchi City', aliases: ['BASUG'] },
  { name: 'Borno State University', shortName: 'BOSU (Maiduguri)', type: 'State', state: 'Borno', city: 'Maiduguri', aliases: ['BOSU'] },
  { name: 'Adamawa State University, Mubi', shortName: 'ADSU (Mubi)', type: 'State', state: 'Adamawa', city: 'Yola & Mubi', aliases: ['ADSU'] },
  { name: 'Gombe State University', shortName: 'GSU (Gombe)', type: 'State', state: 'Gombe', city: 'Gombe City', aliases: ['GSU'] },
  { name: 'Gombe State University of Science and Technology', shortName: 'GSUST (Kumo)', type: 'State', state: 'Gombe', city: 'Gombe City' },
  { name: 'Taraba State University, Jalingo', shortName: 'TSU (Jalingo)', type: 'State', state: 'Taraba', city: 'Jalingo', aliases: ['TSU'] },
  { name: 'Yobe State University, Damaturu', shortName: 'YSU (Damaturu)', type: 'State', state: 'Yobe', city: 'Damaturu & Potiskum', aliases: ['YSU'] },
  { name: 'Moshood Abiola University of Science and Technology', shortName: 'MAUSTECH (Abeokuta)', type: 'State', state: 'Ogun', city: 'Abeokuta' },

  // --- PRIVATE UNIVERSITIES ---
  { name: 'Covenant University', shortName: 'Covenant Univ', type: 'Private', state: 'Ogun', city: 'Ota', aliases: ['CU', 'Covenant', 'Canaanland'] },
  { name: 'Babcock University', shortName: 'Babcock (Ilishan)', type: 'Private', state: 'Ogun', city: 'Sagamu & Remo', aliases: ['Babcock'] },
  { name: 'Bells University of Technology', shortName: 'BELLSTECH (Ota)', type: 'Private', state: 'Ogun', city: 'Ota', aliases: ['Bells'] },
  { name: 'Crawford University', shortName: 'Crawford (Igbesa)', type: 'Private', state: 'Ogun', city: 'Ota' },
  { name: 'Crescent University, Abeokuta', shortName: 'CUAB (Abeokuta)', type: 'Private', state: 'Ogun', city: 'Abeokuta', aliases: ['Crescent'] },
  { name: 'McPherson University', shortName: 'McU (Seriki Sotayo)', type: 'Private', state: 'Ogun', city: 'Abeokuta' },
  { name: 'Mountain Top University', shortName: 'MTU (Makogi Oba)', type: 'Private', state: 'Ogun', city: 'Ota', aliases: ['MTU'] },
  { name: 'Christopher University', shortName: 'UNICHRIS (Mowe)', type: 'Private', state: 'Ogun', city: 'Sagamu & Remo' },
  { name: 'Chrisland University', shortName: 'Chrisland (Abeokuta)', type: 'Private', state: 'Ogun', city: 'Abeokuta' },
  { name: 'Hallmark University', shortName: 'Hallmark (Ijebu-Itele)', type: 'Private', state: 'Ogun', city: 'Ijebu Ode' },
  { name: 'Southwestern University', shortName: 'SWU (Okun-Owa)', type: 'Private', state: 'Ogun', city: 'Ijebu Ode' },
  { name: 'Trinity University', shortName: 'Trinity (Lagos)', type: 'Private', state: 'Lagos', city: 'Lagos Mainland' },
  { name: 'Pan-Atlantic University', shortName: 'PAU (Ibeju-Lekki)', type: 'Private', state: 'Lagos', city: 'Lekki & Ajah', aliases: ['PAU', 'LBS'] },
  { name: 'Caleb University', shortName: 'Caleb (Imota)', type: 'Private', state: 'Lagos', city: 'Ikorodu', aliases: ['Caleb'] },
  { name: 'Anchor University', shortName: 'AUL (Ayobo)', type: 'Private', state: 'Lagos', city: 'Ikeja & Environs' },
  { name: 'Augustine University', shortName: 'AUI (Ilara-Epe)', type: 'Private', state: 'Lagos', city: 'Lekki & Ajah' },
  { name: 'Eko University of Medical and Health Sciences', shortName: 'EkoUNIMED (Ijanikin)', type: 'Private', state: 'Lagos', city: 'Festac & Ojo' },
  { name: 'James Hope University', shortName: 'JHU (Lekki)', type: 'Private', state: 'Lagos', city: 'Lekki & Ajah' },
  { name: 'Lead City University', shortName: 'LCU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan', aliases: ['Lead City'] },
  { name: 'Ajayi Crowther University', shortName: 'ACU (Oyo)', type: 'Private', state: 'Oyo', city: 'Oyo Town', aliases: ['ACU'] },
  { name: 'Dominican University, Ibadan', shortName: 'DUI (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan' },
  { name: 'Dominion University, Ibadan', shortName: 'Dominion (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan' },
  { name: 'KolaDaisi University', shortName: 'KDU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan' },
  { name: 'Precious Cornerstone University', shortName: 'PCU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan' },
  { name: 'Atiba University', shortName: 'Atiba (Oyo)', type: 'Private', state: 'Oyo', city: 'Oyo Town' },
  { name: 'Bowen University', shortName: 'Bowen (Iwo)', type: 'Private', state: 'Osun', city: 'Osogbo', aliases: ['Bowen'] },
  { name: 'Redeemer’s University', shortName: 'RUN (Ede)', type: 'Private', state: 'Osun', city: 'Ede', aliases: ['RUN'] },
  { name: 'Adeleke University', shortName: 'AU (Ede)', type: 'Private', state: 'Osun', city: 'Ede', aliases: ['Adeleke'] },
  { name: 'Fountain University', shortName: 'FUO (Osogbo)', type: 'Private', state: 'Osun', city: 'Osogbo' },
  { name: 'Joseph Ayo Babalola University', shortName: 'JABU (Ikeji-Arakeji)', type: 'Private', state: 'Osun', city: 'Osogbo', aliases: ['JABU'] },
  { name: 'Kings University', shortName: 'KU (Odeomu)', type: 'Private', state: 'Osun', city: 'Osogbo' },
  { name: 'Oduduwa University', shortName: 'OUI (Ipetumodu)', type: 'Private', state: 'Osun', city: 'Ile-Ife' },
  { name: 'Westland University', shortName: 'Westland (Iwo)', type: 'Private', state: 'Osun', city: 'Osogbo' },
  { name: 'Mercy Medical University', shortName: 'MMU (Iwo)', type: 'Private', state: 'Osun', city: 'Osogbo' },
  { name: 'Achievers University', shortName: 'AUO (Owo)', type: 'Private', state: 'Ondo', city: 'Akure' },
  { name: 'Elizade University', shortName: 'EU (Ilara-Mokin)', type: 'Private', state: 'Ondo', city: 'Akure', aliases: ['Elizade'] },
  { name: 'Wesley University, Ondo', shortName: 'Wesley (Ondo)', type: 'Private', state: 'Ondo', city: 'Ondo Town' },
  { name: 'Afe Babalola University', shortName: 'ABUAD (Ado-Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ado-Ekiti', aliases: ['ABUAD'] },
  { name: 'Venite University', shortName: 'Venite (Iloro-Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ado-Ekiti' },
  { name: 'Nile University of Nigeria', shortName: 'Nile Univ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['Nile'] },
  { name: 'Baze University', shortName: 'Baze Univ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['Baze'] },
  { name: 'Veritas University', shortName: 'Veritas (Bwari)', type: 'Private', state: 'Abuja (FCT)', city: 'Kubwa & Dutse', aliases: ['Veritas'] },
  { name: 'African University of Science and Technology', shortName: 'AUST (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['AUST'] },
  { name: 'Philomath University', shortName: 'Philomath (Kuje)', type: 'Private', state: 'Abuja (FCT)', city: 'Lugbe & Airport Road' },
  { name: 'Al-Muhibbah Open University', shortName: 'AOU (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'Miva Open University', shortName: 'Miva (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central', aliases: ['Miva'] },
  { name: 'Iconic Open University', shortName: 'Iconic (Sokoto)', type: 'Private', state: 'Sokoto', city: 'Sokoto City' },
  { name: 'Cosmopolitan University, Abuja', shortName: 'Cosmopolitan (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'Prime University, Kuje', shortName: 'Prime (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'El-Amin University', shortName: 'El-Amin (Minna)', type: 'Private', state: 'Niger', city: 'Minna & Suleja' },
  { name: 'Landmark University', shortName: 'LMU (Omu-Aran)', type: 'Private', state: 'Kwara', city: 'Offa & Malete', aliases: ['Landmark'] },
  { name: 'Al-Hikmah University', shortName: 'Al-Hikmah (Ilorin)', type: 'Private', state: 'Kwara', city: 'Ilorin' },
  { name: 'Crown-Hill University', shortName: 'CHU (Eiyenkorin)', type: 'Private', state: 'Kwara', city: 'Ilorin', aliases: ['Ojaja University'] },
  { name: 'Summit University, Offa', shortName: 'Summit (Offa)', type: 'Private', state: 'Kwara', city: 'Offa & Malete' },
  { name: 'Ahman Pategi University', shortName: 'APU (Patigi)', type: 'Private', state: 'Kwara', city: 'Offa & Malete' },
  { name: 'Thomas Adewumi University', shortName: 'TAU (Oko)', type: 'Private', state: 'Kwara', city: 'Offa & Malete' },
  { name: 'University of Offa', shortName: 'UNIOFFA', type: 'Private', state: 'Kwara', city: 'Offa & Malete' },
  { name: 'Muhammad Kamalud-Deen University', shortName: 'MKU (Ilorin)', type: 'Private', state: 'Kwara', city: 'Ilorin' },
  { name: 'Salem University', shortName: 'Salem (Lokoja)', type: 'Private', state: 'Kogi', city: 'Lokoja' },
  { name: 'University of Mkar', shortName: 'UMM (Mkar)', type: 'Private', state: 'Benue', city: 'Makurdi' },
  { name: 'Bingham University', shortName: 'Bingham (Karu)', type: 'Private', state: 'Nasarawa', city: 'Lafia & Keffi', aliases: ['Bingham'] },
  { name: 'Ave Maria University', shortName: 'Ave Maria (Piyanko)', type: 'Private', state: 'Nasarawa', city: 'Lafia & Keffi' },
  { name: 'Mewar International University', shortName: 'MIU (Masaka)', type: 'Private', state: 'Nasarawa', city: 'Lafia & Keffi' },
  { name: 'Edusoko University, Bida', shortName: 'EUB (Bida)', type: 'Private', state: 'Niger', city: 'Minna & Suleja' },
  { name: 'Newgate University, Minna', shortName: 'NUM (Minna)', type: 'Private', state: 'Niger', city: 'Minna & Suleja' },
  { name: 'Karl-Kumm University, Vom', shortName: 'KKU (Vom)', type: 'Private', state: 'Plateau', city: 'Jos' },
  { name: 'ANAMBRA / Madonna University', shortName: 'Madonna (Elele)', type: 'Private', state: 'Rivers', city: 'Port Harcourt', aliases: ['Madonna'] },
  { name: 'PAMO University of Medical Sciences', shortName: 'PUMS (Port Harcourt)', type: 'Private', state: 'Rivers', city: 'Port Harcourt', aliases: ['PAMO'] },
  { name: 'Wigwe University', shortName: 'Wigwe (Isiokpo)', type: 'Private', state: 'Rivers', city: 'Port Harcourt', aliases: ['Wigwe'] },
  { name: 'Igbinedion University, Okada', shortName: 'IUO (Okada)', type: 'Private', state: 'Edo', city: 'Benin City', aliases: ['Igbinedion'] },
  { name: 'Benson Idahosa University', shortName: 'BIU (Benin)', type: 'Private', state: 'Edo', city: 'Benin City', aliases: ['BIU'] },
  { name: 'Wellspring University', shortName: 'Wellspring (Benin)', type: 'Private', state: 'Edo', city: 'Benin City' },
  { name: 'Samuel Adegboyega University', shortName: 'SAU (Ogwa)', type: 'Private', state: 'Edo', city: 'Benin City' },
  { name: 'Mudiame University, Irrua', shortName: 'MUI (Irrua)', type: 'Private', state: 'Edo', city: 'Benin City' },
  { name: 'Lighthouse University, Evbuobanosa', shortName: 'Lighthouse (Edo)', type: 'Private', state: 'Edo', city: 'Benin City' },
  { name: 'Novena University, Ogume', shortName: 'Novena (Ogume)', type: 'Private', state: 'Delta', city: 'Warri & Abraka' },
  { name: 'Western Delta University', shortName: 'WDU (Oghara)', type: 'Private', state: 'Delta', city: 'Warri & Abraka' },
  { name: 'Edwin Clark University', shortName: 'ECU (Kiagbodo)', type: 'Private', state: 'Delta', city: 'Warri & Abraka' },
  { name: 'Michael and Cecilia Ibru University', shortName: 'MCIU (Agbarha-Otor)', type: 'Private', state: 'Delta', city: 'Warri & Abraka' },
  { name: 'Margaret Lawrence University', shortName: 'MLU (Galilee)', type: 'Private', state: 'Delta', city: 'Asaba' },
  { name: 'Sports University, Idumuje-Ugboko', shortName: 'SUIU (Delta)', type: 'Private', state: 'Delta', city: 'Asaba' },
  { name: 'Obong University', shortName: 'Obong (Uyo)', type: 'Private', state: 'Akwa Ibom', city: 'Uyo' },
  { name: 'Ritman University', shortName: 'Ritman (Ikot Ekpene)', type: 'Private', state: 'Akwa Ibom', city: 'Uyo' },
  { name: 'Topfaith University', shortName: 'Topfaith (Mkpatak)', type: 'Private', state: 'Akwa Ibom', city: 'Uyo' },
  { name: 'Arthur Jarvis University', shortName: 'AJU (Akpabuyo)', type: 'Private', state: 'Cross River', city: 'Calabar' },
  { name: 'Havilla University, Nde-Ikom', shortName: 'HUNI (Ikom)', type: 'Private', state: 'Cross River', city: 'Calabar' },
  { name: 'Hensard University, Toru-Orua', shortName: 'Hensard (Bayelsa)', type: 'Private', state: 'Bayelsa', city: 'Yenagoa & Amassoma' },
  { name: 'Godfrey Okoye University', shortName: 'GOUNI (Enugu)', type: 'Private', state: 'Enugu', city: 'Enugu City', aliases: ['GOUNI'] },
  { name: 'Caritas University', shortName: 'Caritas (Amorji-Nike)', type: 'Private', state: 'Enugu', city: 'Enugu City' },
  { name: 'Coal City University', shortName: 'CCU (Enugu)', type: 'Private', state: 'Enugu', city: 'Enugu City' },
  { name: 'Renaissance University', shortName: 'RNU (Ugbawka)', type: 'Private', state: 'Enugu', city: 'Enugu City' },
  { name: 'Spiritan University, Nneochi', shortName: 'SUN (Nneochi)', type: 'Private', state: 'Abia', city: 'Umuahia' },
  { name: 'Maduka University, Ekwegbe', shortName: 'Maduka (Nsukka)', type: 'Private', state: 'Enugu', city: 'Nsukka' },
  { name: 'Tansian University', shortName: 'TANU (Umunya)', type: 'Private', state: 'Anambra', city: 'Awka' },
  { name: 'Paul University, Awka', shortName: 'Paul Univ (Awka)', type: 'Private', state: 'Anambra', city: 'Awka' },
  { name: 'Legacy University, Okija', shortName: 'Legacy (Okija)', type: 'Private', state: 'Anambra', city: 'Onitsha' },
  { name: 'Peter University, Achina-Onneh', shortName: 'Peter Univ (Anambra)', type: 'Private', state: 'Anambra', city: 'Awka' },
  { name: 'Shanahan University, Onitsha', shortName: 'Shanahan (Onitsha)', type: 'Private', state: 'Anambra', city: 'Onitsha' },
  { name: 'Hezekiah University, Umudi', shortName: 'UNIHEZ (Umudi)', type: 'Private', state: 'Imo', city: 'Owerri' },
  { name: 'Claretian University of Nigeria', shortName: 'CUN (Nekede)', type: 'Private', state: 'Imo', city: 'Owerri' },
  { name: 'Marist University, Umunze', shortName: 'Marist (Anambra)', type: 'Private', state: 'Anambra', city: 'Awka' },
  { name: 'Gregory University, Uturu', shortName: 'GUU (Uturu)', type: 'Private', state: 'Abia', city: 'Umuahia', aliases: ['Gregory'] },
  { name: 'Rhema University, Aba', shortName: 'Rhema (Aba)', type: 'Private', state: 'Abia', city: 'Aba' },
  { name: 'Clifford University, Owerrinta', shortName: 'CLU (Owerrinta)', type: 'Private', state: 'Abia', city: 'Aba' },
  { name: 'Amadeus University, Amizi', shortName: 'Amadeus (Abia)', type: 'Private', state: 'Abia', city: 'Umuahia' },
  { name: 'Evangel University, Akaeze', shortName: 'EUA (Akaeze)', type: 'Private', state: 'Ebonyi', city: 'Abakaliki' },
  { name: 'Skyline University Nigeria', shortName: 'SUN (Kano)', type: 'Private', state: 'Kano', city: 'Kano City', aliases: ['Skyline'] },
  { name: 'Capital City University, Kano', shortName: 'CCUK (Kano)', type: 'Private', state: 'Kano', city: 'Kano City' },
  { name: 'Khalifa Isyaku Rabiu University', shortName: 'KHAIRUN (Kano)', type: 'Private', state: 'Kano', city: 'Kano City' },
  { name: 'Maryam Abacha American University of Nigeria', shortName: 'MAAUN (Kano)', type: 'Private', state: 'Kano', city: 'Kano City', aliases: ['MAAUN'] },
  { name: 'Baba-Ahmed University, Kano', shortName: 'BAU (Kano)', type: 'Private', state: 'Kano', city: 'Kano City' },
  { name: 'Azman University, Kano', shortName: 'Azman (Kano)', type: 'Private', state: 'Kano', city: 'Kano City' },
  { name: 'Greenfield University, Kaduna', shortName: 'GFU (Kaduna)', type: 'Private', state: 'Kaduna', city: 'Kaduna City' },
  { name: 'Nok University, Kachia', shortName: 'NOK (Kachia)', type: 'Private', state: 'Kaduna', city: 'Kaduna City' },
  { name: 'Al-Qalam University, Katsina', shortName: 'AUK (Katsina)', type: 'Private', state: 'Katsina', city: 'Katsina City' },
  { name: 'Khadija University, Majia', shortName: 'KUM (Majia)', type: 'Private', state: 'Jigawa', city: 'Dutse' },
  { name: 'American University of Nigeria', shortName: 'AUN (Yola)', type: 'Private', state: 'Adamawa', city: 'Yola & Mubi', aliases: ['AUN'] },
  { name: 'Al-Ansar University, Maiduguri', shortName: 'AUM (Maiduguri)', type: 'Private', state: 'Borno', city: 'Maiduguri' },
  { name: 'Pen Resource University, Gombe', shortName: 'PRU (Gombe)', type: 'Private', state: 'Gombe', city: 'Gombe City' },
  { name: 'North-Eastern University (formerly Pen Resource)', shortName: 'NEU (Gombe)', type: 'Private', state: 'Gombe', city: 'Gombe City' },
  { name: 'Kwararafa University, Wukari', shortName: 'KUW (Wukari)', type: 'Private', state: 'Taraba', city: 'Jalingo' },
  { name: 'Gerar University of Medical Sciences', shortName: 'GUMED (Imope)', type: 'Private', state: 'Ogun', city: 'Ijebu Ode' },
  { name: 'Saisa University of Medical Sciences and Technology', shortName: 'SUMST (Sokoto)', type: 'Private', state: 'Sokoto', city: 'Sokoto City' },
  { name: 'Rayhaan University, Birnin Kebbi', shortName: 'Rayhaan (Kebbi)', type: 'Private', state: 'Kebbi', city: 'Birnin Kebbi' },
  { name: 'Huda University, Gusau', shortName: 'Huda (Gusau)', type: 'Private', state: 'Zamfara', city: 'Gusau' },
  { name: 'Franco-British International University', shortName: 'FBIU (Kaduna)', type: 'Private', state: 'Kaduna', city: 'Kaduna City' },
  { name: 'Canadian University of Nigeria', shortName: 'CUN (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'European University of Nigeria', shortName: 'EUN (Duboyi)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'Amaj University, Abuja', shortName: 'AMAJ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Central' },
  { name: 'Lux Mundi University, Umuahia', shortName: 'LMU (Umuahia)', type: 'Private', state: 'Abia', city: 'Umuahia' },
  { name: 'Maranatha University, Mgbidi', shortName: 'Maranatha (Imo)', type: 'Private', state: 'Imo', city: 'Owerri' },
  { name: 'Vision University, Ikogosi', shortName: 'Vision (Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ado-Ekiti' },
  { name: 'Hillside University of Science and Technology', shortName: 'HUST (Okemesi)', type: 'Private', state: 'Ekiti', city: 'Ado-Ekiti' },
  { name: 'University on the Niger, Umunya', shortName: 'UNINIGER (Umunya)', type: 'Private', state: 'Anambra', city: 'Onitsha' },
  { name: 'Azariah University, Port Harcourt', shortName: 'Azariah (PH)', type: 'Private', state: 'Rivers', city: 'Port Harcourt' },
  { name: 'Jewel University, Gombe', shortName: 'Jewel (Gombe)', type: 'Private', state: 'Gombe', city: 'Gombe City' },
  { name: 'Sam Maris University, Supare', shortName: 'SMU (Supare)', type: 'Private', state: 'Ondo', city: 'Akure' },
  { name: 'Aletheia University, Ago-Iwoye', shortName: 'Aletheia (Ogun)', type: 'Private', state: 'Ogun', city: 'Ijebu Ode' },
  { name: 'Phoenix University, Agwada', shortName: 'Phoenix (Nasarawa)', type: 'Private', state: 'Nasarawa', city: 'Lafia & Keffi' },
];

export function findNigerianUniversity(value?: string | null): NigerianUniversity | undefined {
  const clean = (value || '').trim().toLowerCase();
  if (!clean) return undefined;
  return NIGERIAN_UNIVERSITIES.find(
    u =>
      u.shortName.toLowerCase() === clean ||
      u.name.toLowerCase() === clean ||
      (u.aliases && u.aliases.some(a => a.toLowerCase() === clean))
  );
}

