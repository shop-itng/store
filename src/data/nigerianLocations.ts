export interface AreaLocation {
  state: string;
  city: string;
  area: string;
}

export interface StateData {
  state: string;
  zone: string;
  lgas: string[];
  cities: {
    city: string;
    areas: string[];
  }[];
}

export const NIGERIAN_STATES: StateData[] = [
  {
    state: 'Abia',
    zone: 'South East',
    lgas: [
      'Aba North', 'Aba South', 'Arochukwu', 'Bende', 'Ikwuano',
      'Isiala Ngwa North', 'Isiala Ngwa South', 'Isuikwuato', 'Obi Ngwa',
      'Ohafia', 'Osisioma Ngwa', 'Ugwunagbo', 'Ukwa East', 'Ukwa West',
      'Umuahia North', 'Umuahia South', 'Umu Nneochi',
    ],
    cities: [
      { city: 'Umuahia North', areas: ['MOUAU / Umudike', 'GRA Umuahia', 'Bank Road', 'Isi Gate'] },
      { city: 'Aba South', areas: ['Ariaria Market Area', 'Faulks Road', 'Abayi', 'GRA Aba'] },
    ],
  },
  {
    state: 'Abuja (FCT)',
    zone: 'North Central',
    lgas: [
      'Abaji', 'Abuja Municipal (AMAC)', 'Bwari', 'Gwagwalada', 'Kuje', 'Kwali',
    ],
    cities: [
      { city: 'Abuja Municipal (AMAC)', areas: ['Wuse 2', 'Maitama', 'Garki', 'Asokoro', 'Utako', 'Jabi', 'Gwarinpa', 'Lugbe'] },
      { city: 'Bwari', areas: ['Kubwa', 'Dutse Alhaji', 'Bwari Central', 'Ushafa'] },
      { city: 'Gwagwalada', areas: ['Gwagwalada Town', 'UNIABUJA Area', 'Zuba'] },
    ],
  },
  {
    state: 'Adamawa',
    zone: 'North East',
    lgas: [
      'Demsa', 'Fufure', 'Ganye', 'Gayuk', 'Gombi', 'Grie', 'Hong', 'Jada',
      'Lamurde', 'Madagali', 'Maiha', 'Mayo-Belwa', 'Michika', 'Mubi North',
      'Mubi South', 'Numan', 'Shelleng', 'Song', 'Toungo', 'Yola North', 'Yola South',
    ],
    cities: [
      { city: 'Yola North', areas: ['Jimeta Main Market', 'Dougirei', 'Karewa'] },
      { city: 'Yola South', areas: ['Yola Town', 'Modibbo Adama Univ Area', 'Lamido Zubairu'] },
      { city: 'Mubi North', areas: ['Mubi Central', 'ADSU Area'] },
    ],
  },
  {
    state: 'Akwa Ibom',
    zone: 'South South',
    lgas: [
      'Abak', 'Eastern Obolo', 'Eket', 'Esit Eket', 'Essien Udim', 'Etim Ekpo',
      'Etinan', 'Ibeno', 'Ibesikpo Asutan', 'Ibiono-Ibom', 'Ika', 'Ikono',
      'Ikot Abasi', 'Ikot Ekpene', 'Ini', 'Itu', 'Mbo', 'Mkpat-Enin',
      'Nsit-Atai', 'Nsit-Ibom', 'Nsit-Ubium', 'Obot Akara', 'Okobo', 'Onna',
      'Oron', 'Oruk Anam', 'Udung-Uko', 'Ukanafun', 'Uruan', 'Urue-Offong/Oruko', 'Uyo',
    ],
    cities: [
      { city: 'Uyo', areas: ['Uniuyo Town Campus', 'Uniuyo Permanent Site', 'Ewet Housing Estate', 'Ikot Ekpene Road', 'Oron Road', 'Shelter Afrique'] },
    ],
  },
  {
    state: 'Anambra',
    zone: 'South East',
    lgas: [
      'Aguata', 'Anambra East', 'Anambra West', 'Anaocha', 'Awka North', 'Awka South',
      'Ayamelum', 'Dunukofia', 'Ekwusigo', 'Idemili North', 'Idemili South',
      'Ihiala', 'Njikoka', 'Nnewi North', 'Nnewi South', 'Ogbaru', 'Onitsha North',
      'Onitsha South', 'Orumba North', 'Orumba South', 'Oyi',
    ],
    cities: [
      { city: 'Awka South', areas: ['Aroma Junction', 'Ifite (UNIZIK)', 'Temp Site', 'Club Road', 'Okpuno'] },
      { city: 'Onitsha North', areas: ['GRA Onitsha', 'Main Market Area', 'Awka Road'] },
      { city: 'Nnewi North', areas: ['Otolo', 'Umudim', 'Nkwo Nnewi'] },
    ],
  },
  {
    state: 'Bauchi',
    zone: 'North East',
    lgas: [
      'Alkaleri', 'Bauchi', 'Bogoro', 'Damban', 'Darazo', 'Dass', 'Gamawa',
      'Ganjuwa', 'Giade', 'Itas/Gadau', "Jama'are", 'Katagum', 'Kirfi',
      'Misau', 'Ningi', 'Shira', 'Tafawa Balewa', 'Toro', 'Warji', 'Zaki',
    ],
    cities: [
      { city: 'Bauchi', areas: ['ATBU (Yelwa)', 'ATBU (Gubi)', 'Federal Poly Bauchi', 'GRA Bauchi'] },
    ],
  },
  {
    state: 'Bayelsa',
    zone: 'South South',
    lgas: [
      'Brass', 'Ekeremor', 'Kolokuma/Opokuma', 'Nembe', 'Ogbia',
      'Sagbama', 'Southern Ijaw', 'Yenagoa',
    ],
    cities: [
      { city: 'Yenagoa', areas: ['Kpansia', 'Amarata', 'Swali', 'Oxbow Lake Area'] },
      { city: 'Southern Ijaw', areas: ['NDU (Amassoma)'] },
    ],
  },
  {
    state: 'Benue',
    zone: 'North Central',
    lgas: [
      'Ado', 'Agatu', 'Apa', 'Buruku', 'Gboko', 'Guma', 'Gwer East', 'Gwer West',
      'Katsina-Ala', 'Konshisha', 'Kwande', 'Logo', 'Makurdi', 'Obi', 'Ogbadibo',
      'Ohimini', 'Oju', 'Okpokwu', 'Otukpo', 'Tarka', 'Ukum', 'Ushongo', 'Vandeikya',
    ],
    cities: [
      { city: 'Makurdi', areas: ['BSU Campus Area', 'High Level', 'Wurukum', 'North Bank', 'JOSTUM Area'] },
    ],
  },
  {
    state: 'Borno',
    zone: 'North East',
    lgas: [
      'Abadam', 'Askira/Uba', 'Bama', 'Bayo', 'Biu', 'Chibok', 'Damboa', 'Dikwa',
      'Gubio', 'Guzamala', 'Gwoza', 'Hawul', 'Jere', 'Kaga', 'Kala/Balge',
      'Konduga', 'Kukawa', 'Kwaya Kusar', 'Mafa', 'Magumeri', 'Maiduguri',
      'Marte', 'Mobbar', 'Monguno', 'Ngala', 'Nganzai', 'Shani',
    ],
    cities: [
      { city: 'Maiduguri', areas: ['UNIMAID Campus Area', 'Post Office Area', 'GRA Maiduguri', 'Baga Road'] },
    ],
  },
  {
    state: 'Cross River',
    zone: 'South South',
    lgas: [
      'Abi', 'Akamkpa', 'Akpabuyo', 'Bakassi', 'Bekwarra', 'Biase', 'Boki',
      'Calabar Municipal', 'Calabar South', 'Etung', 'Ikom', 'Obanliku',
      'Obubra', 'Obudu', 'Odukpani', 'Ogoja', 'Yakuur', 'Yala',
    ],
    cities: [
      { city: 'Calabar Municipal', areas: ['Unical Campus Area', 'Marian Road', 'State Housing', 'Murtala Mohammed Way'] },
      { city: 'Calabar South', areas: ['Goldie Street', 'Mount Zion', 'Watt Market'] },
    ],
  },
  {
    state: 'Delta',
    zone: 'South South',
    lgas: [
      'Aniocha North', 'Aniocha South', 'Bomadi', 'Burutu', 'Ethiope East',
      'Ethiope West', 'Ika North East', 'Ika South', 'Isoko North', 'Isoko South',
      'Ndokwa East', 'Ndokwa West', 'Okpe', 'Oshimili North', 'Oshimili South',
      'Patani', 'Sapele', 'Udu', 'Ughelli North', 'Ughelli South', 'Ukwuani',
      'Uvwie', 'Warri North', 'Warri South', 'Warri South West',
    ],
    cities: [
      { city: 'Oshimili South', areas: ['Okpanam Road', 'Nnebisi Road', 'Cable Point', 'GRA Asaba'] },
      { city: 'Ethiope East', areas: ['DELSU Abraka', 'Eku', 'Obiaruku'] },
      { city: 'Uvwie', areas: ['Effurun', 'PTI Area', 'Airport Road Warri', 'Enerhen'] },
    ],
  },
  {
    state: 'Ebonyi',
    zone: 'South East',
    lgas: [
      'Abakaliki', 'Afikpo North', 'Afikpo South', 'Ebonyi', 'Ezza North',
      'Ezza South', 'Ikwo', 'Ishielu', 'Ivo', 'Izzi', 'Ohaozara', 'Ohaukwu', 'Onicha',
    ],
    cities: [
      { city: 'Abakaliki', areas: ['EBSU Perm Site', 'Water Works Road', 'Mile 50', 'Ogoja Road', 'Kpirikpiri'] },
    ],
  },
  {
    state: 'Edo',
    zone: 'South South',
    lgas: [
      'Akoko-Edo', 'Egor', 'Esan Central', 'Esan North-East', 'Esan South-East',
      'Esan West', 'Etsako Central', 'Etsako East', 'Etsako West', 'Igueben',
      'Ikpoba Okha', 'Orhionmwon', 'Oredo', 'Ovia North-East', 'Ovia South-West',
      'Owan East', 'Owan West', 'Uhunmwonde',
    ],
    cities: [
      { city: 'Ovia North-East', areas: ['Ugbowo (Uniben)', 'Oluku', 'Okada'] },
      { city: 'Oredo', areas: ['GRA Benin', 'Ring Road', 'Airport Road', 'New Benin'] },
      { city: 'Esan West', areas: ['Ekpoma (AAU)'] },
    ],
  },
  {
    state: 'Ekiti',
    zone: 'South West',
    lgas: [
      'Ado Ekiti', 'Efon', 'Ekiti East', 'Ekiti South-West', 'Ekiti West',
      'Emure', 'Gbonyin', 'Ido Osi', 'Ijero', 'Ikere', 'Ikole', 'Ilejemeje',
      'Irepodun/Ifelodun', 'Ise/Orun', 'Moba', 'Oye',
    ],
    cities: [
      { city: 'Ado Ekiti', areas: ['EKSU Campus Gate', 'Fajuyi Park', 'GRA Ado', 'Basiri', 'Ajilosun', 'ABUAD Area'] },
      { city: 'Ikere', areas: ['BOUESTI Area', 'Ikere Central'] },
      { city: 'Oye', areas: ['FUOYE Campus Area', 'Oye Central'] },
    ],
  },
  {
    state: 'Enugu',
    zone: 'South East',
    lgas: [
      'Aninri', 'Awgu', 'Enugu East', 'Enugu North', 'Enugu South', 'Ezeagu',
      'Igbo Etiti', 'Igbo Eze North', 'Igbo Eze South', 'Isi Uzo', 'Nkanu East',
      'Nkanu West', 'Nsukka', 'Oji River', 'Udenu', 'Udi', 'Uzo Uwani',
    ],
    cities: [
      { city: 'Enugu North', areas: ['Independence Layout', 'New Haven', 'Ogui Road', 'GRA Enugu'] },
      { city: 'Enugu East', areas: ['Trans-Ekulu', 'Abakpa', 'Emene'] },
      { city: 'Nsukka', areas: ['UNN Campus Area', 'Ofulonu', 'Total Roundabout', 'University Market'] },
    ],
  },
  {
    state: 'Gombe',
    zone: 'North East',
    lgas: [
      'Akko', 'Balanga', 'Billiri', 'Dukku', 'Funakaye', 'Gombe',
      'Kaltungo', 'Kwami', 'Nafada', 'Shongom', 'Yamaltu/Deba',
    ],
    cities: [
      { city: 'Gombe', areas: ['Gombe State Univ Area', 'GRA Gombe', 'Tudun Wada'] },
      { city: 'Akko', areas: ['Federal Univ Kashere', 'Kumo'] },
    ],
  },
  {
    state: 'Imo',
    zone: 'South East',
    lgas: [
      'Aboh Mbaise', 'Ahiazu Mbaise', 'Ehime Mbano', 'Ezinihitte', 'Ideato North',
      'Ideato South', 'Ihitte/Uboma', 'Ikeduru', 'Isiala Mbano', 'Isu',
      'Mbaitoli', 'Ngor Okpala', 'Njaba', 'Nkwerre', 'Nwangele', 'Obowo',
      'Oguta', 'Ohaji/Egbema', 'Okigwe', 'Onuimo', 'Orlu', 'Orsu',
      'Oru East', 'Oru West', 'Owerri Municipal', 'Owerri North', 'Owerri West',
    ],
    cities: [
      { city: 'Owerri Municipal', areas: ['IMSU Gate Area', 'Aladinma', 'Ikenegbu', 'Tetlow Road'] },
      { city: 'Owerri West', areas: ['FUTO (Ihiagwa)', 'Nekede', 'World Bank Estate'] },
    ],
  },
  {
    state: 'Jigawa',
    zone: 'North West',
    lgas: [
      'Auyo', 'Babura', 'Biriniwa', 'Birnin Kudu', 'Buji', 'Dutse', 'Gagarawa',
      'Garki', 'Gumel', 'Guri', 'Gwaram', 'Gwiwa', 'Hadejia', 'Jahun',
      'Kafin Hausa', 'Kaugama', 'Kazaure', 'Kiri Kasama', 'Kiyawa', 'Maigatari',
      'Malam Madori', 'Miga', 'Ringim', 'Roni', 'Sule Tankarkar', 'Taura', 'Yankwashi',
    ],
    cities: [
      { city: 'Dutse', areas: ['Federal Univ Dutse (FUD)', 'GRA Dutse', 'Kiyawa Road'] },
    ],
  },
  {
    state: 'Kaduna',
    zone: 'North West',
    lgas: [
      'Birnin Gwari', 'Chikun', 'Giwa', 'Igabi', 'Ikara', 'Jaba', "Jema'a",
      'Kachia', 'Kaduna North', 'Kaduna South', 'Kagarko', 'Kajuru', 'Kaura',
      'Kauru', 'Kubau', 'Kudan', 'Lere', 'Makarfi', 'Sabon Gari', 'Sanga',
      'Soba', 'Zangon Kataf', 'Zaria',
    ],
    cities: [
      { city: 'Kaduna North', areas: ['Malali', 'GRA Kaduna', 'KASU Area', 'Ungwan Rimi'] },
      { city: 'Kaduna South', areas: ['Barnawa', 'Makera', 'Tudun Wada'] },
      { city: 'Sabon Gari', areas: ['Samaru (ABU)', 'Sabon Gari Zaria', 'PZ Area'] },
      { city: 'Zaria', areas: ['Kongo (ABU)', 'Tudun Wada Zaria', 'Zaria City'] },
    ],
  },
  {
    state: 'Kano',
    zone: 'North West',
    lgas: [
      'Ajingi', 'Albasu', 'Bagwai', 'Bebeji', 'Bichi', 'Bunkure', 'Dala',
      'Dambatta', 'Dawakin Kudu', 'Dawakin Tofa', 'Doguwa', 'Fagge', 'Gabasawa',
      'Garko', 'Garun Mallam', 'Gaya', 'Gezawa', 'Gwale', 'Gwarzo', 'Kabo',
      'Kano Municipal', 'Karaye', 'Kibiya', 'Kiru', 'Kumbotso', 'Kunchi', 'Kura',
      'Madobi', 'Makoda', 'Minjibir', 'Nasarawa', 'Rano', 'Rimin Gado', 'Rogo',
      'Shanono', 'Sumaila', 'Takai', 'Tarauni', 'Tofa', 'Tsanyawa',
      'Tudun Wada', 'Ungogo', 'Warawa', 'Wudil',
    ],
    cities: [
      { city: 'Kano Municipal', areas: ['BUK Old Site', 'Sabon Gari', 'Tarauni', 'Kano City'] },
      { city: 'Ungogo', areas: ['BUK New Site', 'Rijiyar Zaki'] },
      { city: 'Nasarawa', areas: ['Nassarawa GRA', 'Bompai', 'Hotoro'] },
    ],
  },
  {
    state: 'Katsina',
    zone: 'North West',
    lgas: [
      'Bakori', 'Batagarawa', 'Batsari', 'Baure', 'Bindawa', 'Charanchi',
      'Dan Musa', 'Dandume', 'Danja', 'Daura', 'Dutsi', 'Dutsin Ma',
      'Faskari', 'Funtua', 'Ingawa', 'Jibia', 'Kafur', 'Kaita', 'Kankara',
      'Kankia', 'Katsina', 'Kurfi', 'Kusada', "Mai'Adua", 'Malumfashi', 'Mani',
      'Mashi', 'Matazu', 'Musawa', 'Rimi', 'Sabuwa', 'Safana', 'Sandamu', 'Zango',
    ],
    cities: [
      { city: 'Katsina', areas: ['UMYU Area', 'GRA Katsina', 'Kofar Kaura'] },
      { city: 'Dutsin Ma', areas: ['FUDMA Campus Area'] },
    ],
  },
  {
    state: 'Kebbi',
    zone: 'North West',
    lgas: [
      'Aleiro', 'Arewa Dandi', 'Argungu', 'Augie', 'Bagudo', 'Birnin Kebbi',
      'Bunza', 'Dandi', 'Fakai', 'Gwandu', 'Jega', 'Kalgo', 'Koko/Besse',
      'Maiyama', 'Ngaski', 'Sakaba', 'Shanga', 'Suru', 'Wasagu/Danko', 'Yauri', 'Zuru',
    ],
    cities: [
      { city: 'Birnin Kebbi', areas: ['FUBK Area', 'GRA Birnin Kebbi', 'Haliru Abdu Secretariat Area'] },
    ],
  },
  {
    state: 'Kogi',
    zone: 'North Central',
    lgas: [
      'Adavi', 'Ajaokuta', 'Ankpa', 'Bassa', 'Dekina', 'Ibaji', 'Idah',
      'Igalamela Odolu', 'Ijumu', 'Kabba/Bunu', 'Kogi', 'Lokoja', 'Mopa Muro',
      'Ofu', 'Ogori/Magongo', 'Okehi', 'Okene', 'Olamaboro', 'Omala',
      'Yagba East', 'Yagba West',
    ],
    cities: [
      { city: 'Lokoja', areas: ['Federal Univ Lokoja', 'GRA Lokoja', 'Ganaja Village', 'Paparanda'] },
      { city: 'Dekina', areas: ['Anyigba (PAAU)'] },
    ],
  },
  {
    state: 'Kwara',
    zone: 'North Central',
    lgas: [
      'Asa', 'Baruten', 'Edu', 'Ekiti', 'Ifelodun', 'Ilorin East', 'Ilorin South',
      'Ilorin West', 'Irepodun', 'Isin', 'Kaiama', 'Moro', 'Offa', 'Oke Ero',
      'Oyun', 'Pategi',
    ],
    cities: [
      { city: 'Ilorin South', areas: ['Tanke (Unilorin)', 'Fate Road', 'GRA Ilorin', 'Tipper Garage', 'Gaa Akanbi'] },
      { city: 'Ilorin West', areas: ['Taiwo Road', 'Post Office', 'Adewole', 'Al-Hikmah Area'] },
      { city: 'Moro', areas: ['KWASU / Malete Area'] },
      { city: 'Offa', areas: ['Offa Poly Area', 'Olofa Way'] },
    ],
  },
  {
    state: 'Lagos',
    zone: 'South West',
    lgas: [
      'Agege', 'Ajeromi-Ifelodun', 'Alimosho', 'Amuwo-Odofin', 'Apapa', 'Badagry',
      'Epe', 'Eti-Osa', 'Ibeju-Lekki', 'Ifako-Ijaiye', 'Ikeja', 'Ikorodu',
      'Kosofe', 'Lagos Island', 'Lagos Mainland', 'Mushin', 'Ojo',
      'Oshodi-Isolo', 'Shomolu', 'Surulere',
    ],
    cities: [
      { city: 'Lagos Mainland', areas: ['Yaba', 'Sabo', 'Ebute Metta', 'Jibowu', 'Bariga', 'Fadeyi'] },
      { city: 'Surulere', areas: ['Bode Thomas', 'Adeniran Ogunsanya', 'Aguda', 'Iponri'] },
      { city: 'Ikeja', areas: ['Allen Avenue', 'Opebi', 'Computer Village', 'GRA Ikeja', 'Ogba', 'Alausa', 'Ojodu Berger'] },
      { city: 'Eti-Osa', areas: ['Victoria Island (VI)', 'Ikoyi', 'Lekki Phase 1', 'Ikate', 'Chevron', 'VGC', 'Ajah'] },
      { city: 'Lagos Island', areas: ['Marina', 'Obalende', 'Onikan', 'CMS'] },
      { city: 'Ikorodu', areas: ['Ikorodu Town', 'Agric', 'Benson', 'Ogolonto', 'LASUSTECH Area', 'Igbogbo'] },
      { city: 'Ojo', areas: ['LASU / Ojo', 'Alaba', 'Okokomaiko', 'Festac Town', 'Mile 2'] },
      { city: 'Kosofe', areas: ['Gbagada', 'Anthony Village', 'Maryland', 'Ketu', 'Magodo'] },
    ],
  },
  {
    state: 'Nasarawa',
    zone: 'North Central',
    lgas: [
      'Akwanga', 'Awe', 'Doma', 'Karu', 'Keana', 'Keffi', 'Kokona',
      'Lafia', 'Nasarawa', 'Nasarawa Egon', 'Obi', 'Toto', 'Wamba',
    ],
    cities: [
      { city: 'Keffi', areas: ['NSUK Area', 'Keffi Central'] },
      { city: 'Lafia', areas: ['Lafia GRA', 'FULAFIA Area'] },
      { city: 'Karu', areas: ['Mararaba', 'Masaka', 'Bingham Area'] },
    ],
  },
  {
    state: 'Niger',
    zone: 'North Central',
    lgas: [
      'Agaie', 'Agwara', 'Bida', 'Borgu', 'Bosso', 'Chanchaga', 'Edati',
      'Gbako', 'Gurara', 'Katcha', 'Kontagora', 'Lapai', 'Lavun', 'Magama',
      'Mariga', 'Mashegu', 'Mokwa', 'Moya', 'Paikoro', 'Rafi', 'Rijau',
      'Shiroro', 'Suleja', 'Tafa', 'Wushishi',
    ],
    cities: [
      { city: 'Bosso', areas: ['FUT Minna (Gidan Kwano)', 'FUT Minna (Bosso)'] },
      { city: 'Chanchaga', areas: ['Tunga', 'GRA Minna'] },
      { city: 'Suleja', areas: ['Suleja Main Market', 'Madalla'] },
    ],
  },
  {
    state: 'Ogun',
    zone: 'South West',
    lgas: [
      'Abeokuta North', 'Abeokuta South', 'Ado-Odo/Ota', 'Egbado North',
      'Egbado South', 'Ewekoro', 'Ifo', 'Ijebu East', 'Ijebu North',
      'Ijebu North East', 'Ijebu Ode', 'Ikenne', 'Imeko Afon', 'Ipokia',
      'Obafemi Owode', 'Odeda', 'Odogbolu', 'Ogun Waterside', 'Remo North', 'Shagamu',
    ],
    cities: [
      { city: 'Abeokuta South', areas: ['Ibara', 'Kuto', 'Pansheke', 'Asero', 'Oke-Mosan', 'Adigbe'] },
      { city: 'Odeda', areas: ['Camp (FUNAAB)', 'Alabata', 'Obantoko'] },
      { city: 'Ado-Odo/Ota', areas: ['Covenant / Canaanland', 'Sango Ota', 'Bells Area', 'Toll Gate', 'Itele'] },
      { city: 'Shagamu', areas: ['GRA Sagamu', 'Sabo Sagamu', 'Isale Oko'] },
      { city: 'Ikenne', areas: ['Ilishan-Remo (Babcock)', 'Iperu'] },
      { city: 'Ijebu Ode', areas: ['Ijebu Ode Town', 'Molipa', 'TASUED / Ijagun', 'Igbeba'] },
    ],
  },
  {
    state: 'Ondo',
    zone: 'South West',
    lgas: [
      'Akoko North-East', 'Akoko North-West', 'Akoko South-East', 'Akoko South-West',
      'Akure North', 'Akure South', 'Ese Odo', 'Idanre', 'Ifedore', 'Ilaje',
      'Ile Oluji/Okeigbo', 'Irele', 'Odigbo', 'Okitipupa', 'Ondo East',
      'Ondo West', 'Ose', 'Owo',
    ],
    cities: [
      { city: 'Akure South', areas: ['FUTA North Gate', 'FUTA South Gate', 'Alagbaka GRA', 'Ijapo Estate', 'Oba Adesida Road', 'Oja Oba'] },
      { city: 'Ondo West', areas: ['UNIMED Area', 'Yaba Ondo', 'Ondo Central'] },
    ],
  },
  {
    state: 'Osun',
    zone: 'South West',
    lgas: [
      'Aiyedaade', 'Aiyedire', 'Atakunmosa East', 'Atakunmosa West', 'Boluwaduro',
      'Boripe', 'Ede North', 'Ede South', 'Egbedore', 'Ejigbo', 'Ife Central',
      'Ife East', 'Ife North', 'Ife South', 'Ifedayo', 'Ifelodun', 'Ila',
      'Ilesa East', 'Ilesa West', 'Irepodun', 'Irewole', 'Isokan', 'Iwo',
      'Obokun', 'Odo Otin', 'Ola Oluwa', 'Olorunda', 'Oriade', 'Orolu', 'Osogbo',
    ],
    cities: [
      { city: 'Osogbo', areas: ['Alekuwodo', 'Ogo-Oluwa', 'Oke-Fia', 'Station Road', 'UNIOSUN Area'] },
      { city: 'Ife Central', areas: ['OAU Campus Gate', 'Mayfair', 'Asherifa', 'Lagere', 'Ede Road'] },
      { city: 'Ede North', areas: ['Federal Poly Area', 'Adeleke Univ Area', 'RUN Area', 'Ede Central'] },
    ],
  },
  {
    state: 'Oyo',
    zone: 'South West',
    lgas: [
      'Afijio', 'Akinyele', 'Atiba', 'Atisbo', 'Egbeda', 'Ibadan North',
      'Ibadan North-East', 'Ibadan North-West', 'Ibadan South-East',
      'Ibadan South-West', 'Ibarapa Central', 'Ibarapa East', 'Ibarapa North',
      'Ido', 'Irepo', 'Iseyin', 'Itesiwaju', 'Iwajowa', 'Kajola', 'Lagelu',
      'Ogbomosho North', 'Ogbomosho South', 'Ogo Oluwa', 'Olorunsogo',
      'Oluyole', 'Ona Ara', 'Orelope', 'Ori Ire', 'Oyo East', 'Oyo West',
      'Saki East', 'Saki West', 'Surulere',
    ],
    cities: [
      { city: 'Ibadan North', areas: ['Bodija', 'UI / Agbowo', 'Samonda', 'Mokola', 'Sango'] },
      { city: 'Ibadan South-West', areas: ['Ring Road', 'Challenge', 'Dugbe', 'Oluyole'] },
      { city: 'Ogbomosho North', areas: ['Under G (LAUTECH)', 'Caretaker', 'Takie', 'Adenike'] },
      { city: 'Oyo East', areas: ['Ajayi Crowther Area', 'Owode', 'Isale Oyo'] },
    ],
  },
  {
    state: 'Plateau',
    zone: 'North Central',
    lgas: [
      'Barkin Ladi', 'Bassa', 'Bokkos', 'Jos East', 'Jos North', 'Jos South',
      'Kanam', 'Kanke', 'Langtang North', 'Langtang South', 'Mangu', 'Mikang',
      'Pankshin', "Qua'an Pan", 'Riyom', 'Shendam', 'Wase',
    ],
    cities: [
      { city: 'Jos North', areas: ['Unijos (Naraguta)', 'Unijos (Bauchi Road)', 'Terminus', 'Tudun Wada'] },
      { city: 'Jos South', areas: ['Rayfield', 'Bukuru'] },
    ],
  },
  {
    state: 'Rivers',
    zone: 'South South',
    lgas: [
      'Abua/Odual', 'Ahoada East', 'Ahoada West', 'Akuku-Toru', 'Andoni',
      'Asari-Toru', 'Bonny', 'Degema', 'Eleme', 'Emuoha', 'Etche', 'Gokana',
      'Ikwerre', 'Khana', 'Obio/Akpor', 'Ogba/Egbema/Ndoni', 'Ogu/Bolo',
      'Okrika', 'Omuma', 'Opobo/Nkoro', 'Oyigbo', 'Port Harcourt', 'Tai',
    ],
    cities: [
      { city: 'Port Harcourt', areas: ['GRA Phase 2', 'D/Line', 'Peter Odili Road', 'Old GRA', 'RSU Nkpolu'] },
      { city: 'Obio/Akpor', areas: ['Choba (Uniport)', 'Rumuokoro', 'Woji', 'Trans-Amadi', 'Ada George'] },
    ],
  },
  {
    state: 'Sokoto',
    zone: 'North West',
    lgas: [
      'Binji', 'Bodinga', 'Dange Shuni', 'Gada', 'Goronyo', 'Gudu',
      'Gwadabawa', 'Illela', 'Isa', 'Kebbe', 'Kware', 'Rabah', 'Sabon Birni',
      'Shagari', 'Silame', 'Sokoto North', 'Sokoto South', 'Tambuwal',
      'Tangaza', 'Tureta', 'Wamako', 'Wurno', 'Yabo',
    ],
    cities: [
      { city: 'Wamako', areas: ['UDUS (Permanent Site)', 'Runjin Sambo'] },
      { city: 'Sokoto North', areas: ['UDUS (Town Campus)', 'GRA Sokoto'] },
    ],
  },
  {
    state: 'Taraba',
    zone: 'North East',
    lgas: [
      'Ardo Kola', 'Bali', 'Donga', 'Gashaka', 'Gassol', 'Ibi', 'Jalingo',
      'Karim Lamido', 'Kumi', 'Lau', 'Sardauna', 'Takum', 'Ussa',
      'Wukari', 'Yorro', 'Zing',
    ],
    cities: [
      { city: 'Jalingo', areas: ['Taraba State Univ Area', 'GRA Jalingo'] },
      { city: 'Wukari', areas: ['Federal Univ Wukari', 'Wukari Central'] },
    ],
  },
  {
    state: 'Yobe',
    zone: 'North East',
    lgas: [
      'Bade', 'Bursari', 'Damaturu', 'Fika', 'Fune', 'Geidam', 'Gujba',
      'Gulani', 'Jakusko', 'Karasuwa', 'Machina', 'Nangere', 'Nguru',
      'Potiskum', 'Tarmuwa', 'Yunusari', 'Yusufari',
    ],
    cities: [
      { city: 'Damaturu', areas: ['Yobe State Univ Area', 'Federal Poly Damaturu'] },
      { city: 'Potiskum', areas: ['Potiskum Central'] },
    ],
  },
  {
    state: 'Zamfara',
    zone: 'North West',
    lgas: [
      'Anka', 'Bakura', 'Birnin Magaji/Kiyaw', 'Bukkuyum', 'Bungudu',
      'Chafe', 'Gummi', 'Gusau', 'Kaura Namoda', 'Maradun', 'Maru',
      'Shinkafi', 'Talata Mafara', 'Zurmi',
    ],
    cities: [
      { city: 'Gusau', areas: ['Federal Univ Gusau Area', 'GRA Gusau', 'Canteen Area'] },
    ],
  },
];

export function getStateLgas(stateName?: string | null): string[] {
  if (!stateName) return [];
  const found = NIGERIAN_STATES.find(
    s => s.state.toLowerCase() === stateName.trim().toLowerCase()
  );
  return found ? found.lgas : [];
}

/**
 * Calculates delivery cost between two locations:
 * - Same area: ₦300 (or free local pickup spot)
 * - Same LGA/city, different area: ₦800 (local dispatch)
 * - Same state, different LGA/city: ₦1,500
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
  isPopular?: boolean;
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
 * Comprehensive directory of NUC-approved Federal, State, and Private universities in Nigeria,
 * with all popular campuses flagged for quick selection.
 */
export const NIGERIAN_UNIVERSITIES: NigerianUniversity[] = [
  // --- FEDERAL UNIVERSITIES ---
  { name: 'University of Lagos', shortName: 'UNILAG', type: 'Federal', state: 'Lagos', city: 'Lagos Mainland', aliases: ['UNILAG'], isPopular: true },
  { name: 'University of Ibadan', shortName: 'UI (Ibadan)', type: 'Federal', state: 'Oyo', city: 'Ibadan North', aliases: ['UI', 'Unibadan'], isPopular: true },
  { name: 'Obafemi Awolowo University', shortName: 'OAU (Ile-Ife)', type: 'Federal', state: 'Osun', city: 'Ife Central', aliases: ['OAU', 'Great Ife'], isPopular: true },
  { name: 'University of Nigeria, Nsukka', shortName: 'UNN (Nsukka)', type: 'Federal', state: 'Enugu', city: 'Nsukka', aliases: ['UNN'], isPopular: true },
  { name: 'Ahmadu Bello University', shortName: 'ABU (Zaria)', type: 'Federal', state: 'Kaduna', city: 'Sabon Gari', aliases: ['ABU', 'Zaria'], isPopular: true },
  { name: 'University of Ilorin', shortName: 'UNILORIN', type: 'Federal', state: 'Kwara', city: 'Ilorin South', aliases: ['Unilorin', 'Better by Far'], isPopular: true },
  { name: 'Federal University of Technology, Akure', shortName: 'FUTA (Akure)', type: 'Federal', state: 'Ondo', city: 'Akure South', aliases: ['FUTA'], isPopular: true },
  { name: 'University of Benin', shortName: 'UNIBEN', type: 'Federal', state: 'Edo', city: 'Ovia North-East', aliases: ['Uniben', 'Ugbowo'], isPopular: true },
  { name: 'University of Port Harcourt', shortName: 'UNIPORT', type: 'Federal', state: 'Rivers', city: 'Obio/Akpor', aliases: ['Uniport', 'Choba'], isPopular: true },
  { name: 'Nnamdi Azikiwe University', shortName: 'UNIZIK (Awka)', type: 'Federal', state: 'Anambra', city: 'Awka South', aliases: ['UNIZIK', 'NAU'], isPopular: true },
  { name: 'University of Calabar', shortName: 'UNICAL', type: 'Federal', state: 'Cross River', city: 'Calabar Municipal', aliases: ['Unical'], isPopular: true },
  { name: 'University of Uyo', shortName: 'UNIUYO', type: 'Federal', state: 'Akwa Ibom', city: 'Uyo', aliases: ['Uniuyo'], isPopular: true },
  { name: 'University of Jos', shortName: 'UNIJOS', type: 'Federal', state: 'Plateau', city: 'Jos North', aliases: ['Unijos'], isPopular: true },
  { name: 'University of Maiduguri', shortName: 'UNIMAID', type: 'Federal', state: 'Borno', city: 'Maiduguri', aliases: ['Unimaid'], isPopular: true },
  { name: 'Bayero University, Kano', shortName: 'BUK (Kano)', type: 'Federal', state: 'Kano', city: 'Kano Municipal', aliases: ['BUK'], isPopular: true },
  { name: 'Usmanu Danfodiyo University, Sokoto', shortName: 'UDUSOK', type: 'Federal', state: 'Sokoto', city: 'Wamako', aliases: ['UDUS'], isPopular: true },
  { name: 'University of Abuja', shortName: 'UNIABUJA', type: 'Federal', state: 'Abuja (FCT)', city: 'Gwagwalada', aliases: ['Uniabuja', 'Gwagwalada'], isPopular: true },
  { name: 'Federal University of Technology, Minna', shortName: 'FUTMINNA', type: 'Federal', state: 'Niger', city: 'Bosso', aliases: ['FUT Minna'], isPopular: true },
  { name: 'Federal University of Technology, Owerri', shortName: 'FUTO', type: 'Federal', state: 'Imo', city: 'Owerri West', aliases: ['FUTO', 'Ihiagwa'], isPopular: true },
  { name: 'Federal University of Agriculture, Abeokuta', shortName: 'FUNAAB', type: 'Federal', state: 'Ogun', city: 'Odeda', aliases: ['FUNAAB', 'UNAAB'], isPopular: true },
  { name: 'Abubakar Tafawa Balewa University', shortName: 'ATBU (Bauchi)', type: 'Federal', state: 'Bauchi', city: 'Bauchi', aliases: ['ATBU'], isPopular: true },
  { name: 'Modibbo Adama University, Yola', shortName: 'MAU (Yola)', type: 'Federal', state: 'Adamawa', city: 'Yola South', aliases: ['MAUTECH'] },
  { name: 'Michael Okpara University of Agriculture, Umudike', shortName: 'MOUAU', type: 'Federal', state: 'Abia', city: 'Umuahia North', aliases: ['MOUAU', 'Umudike'] },
  { name: 'Joseph Sarwuan Tarka University, Makurdi', shortName: 'JOSTUM (Makurdi)', type: 'Federal', state: 'Benue', city: 'Makurdi', aliases: ['FUAM', 'UAM'] },
  { name: 'Federal University, Oye-Ekiti', shortName: 'FUOYE', type: 'Federal', state: 'Ekiti', city: 'Oye', aliases: ['FUOYE'], isPopular: true },
  { name: 'Federal University, Otuoke', shortName: 'FUOTUOKE', type: 'Federal', state: 'Bayelsa', city: 'Ogbia', aliases: ['FUO'] },
  { name: 'Federal University, Lafia', shortName: 'FULAFIA', type: 'Federal', state: 'Nasarawa', city: 'Lafia', aliases: ['FULafia'] },
  { name: 'Federal University, Lokoja', shortName: 'FULOKOJA', type: 'Federal', state: 'Kogi', city: 'Lokoja', aliases: ['FUL'] },
  { name: 'Federal University, Dutse', shortName: 'FUD (Dutse)', type: 'Federal', state: 'Jigawa', city: 'Dutse', aliases: ['FUD'] },
  { name: 'Federal University, Dutsin-Ma', shortName: 'FUDMA', type: 'Federal', state: 'Katsina', city: 'Dutsin Ma', aliases: ['FUDMA'] },
  { name: 'Federal University, Kashere', shortName: 'FUKASHERE', type: 'Federal', state: 'Gombe', city: 'Akko', aliases: ['FUK'] },
  { name: 'Federal University, Wukari', shortName: 'FUWUKARI', type: 'Federal', state: 'Taraba', city: 'Wukari', aliases: ['FUW'] },
  { name: 'Federal University, Gusau', shortName: 'FUGUS', type: 'Federal', state: 'Zamfara', city: 'Gusau', aliases: ['FUGUS'] },
  { name: 'Federal University, Birnin Kebbi', shortName: 'FUBK', type: 'Federal', state: 'Kebbi', city: 'Birnin Kebbi', aliases: ['FUBK'] },
  { name: 'Federal University, Gashua', shortName: 'FUGASHUA', type: 'Federal', state: 'Yobe', city: 'Bade', aliases: ['FUGA'] },
  { name: 'Alex Ekwueme Federal University, Ndufu-Alike', shortName: 'AE-FUNAI', type: 'Federal', state: 'Ebonyi', city: 'Ikwo', aliases: ['FUNAI'] },
  { name: 'Federal University of Petroleum Resources, Effurun', shortName: 'FUPRE', type: 'Federal', state: 'Delta', city: 'Uvwie', aliases: ['FUPRE'] },
  { name: 'National Open University of Nigeria', shortName: 'NOUN', type: 'Federal', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)', aliases: ['NOUN'], isPopular: true },
  { name: 'Nigerian Defence Academy', shortName: 'NDA (Kaduna)', type: 'Federal', state: 'Kaduna', city: 'Kaduna North', aliases: ['NDA'] },
  { name: 'Nigeria Police Academy, Wudil', shortName: 'POLAC (Wudil)', type: 'Federal', state: 'Kano', city: 'Wudil', aliases: ['POLAC'] },
  { name: 'Nigerian Maritime University, Okerenkoko', shortName: 'NMU', type: 'Federal', state: 'Delta', city: 'Warri South West', aliases: ['NMU'] },
  { name: 'Air Force Institute of Technology, Kaduna', shortName: 'AFIT (Kaduna)', type: 'Federal', state: 'Kaduna', city: 'Igabi', aliases: ['AFIT'] },
  { name: 'Nigerian Army University, Biu', shortName: 'NAUB (Biu)', type: 'Federal', state: 'Borno', city: 'Biu', aliases: ['NAUB'] },
  { name: 'Federal University of Health Sciences, Otukpo', shortName: 'FUHSO', type: 'Federal', state: 'Benue', city: 'Otukpo', aliases: ['FUHSO'] },
  { name: 'Federal University of Health Sciences, Azare', shortName: 'FUHSA', type: 'Federal', state: 'Bauchi', city: 'Katagum', aliases: ['FUHSA'] },
  { name: 'Federal University of Health Sciences, Ila-Orangun', shortName: 'FUHSI', type: 'Federal', state: 'Osun', city: 'Ila', aliases: ['FUHSI'] },
  { name: 'Federal University of Technology, Babura', shortName: 'FUTB (Babura)', type: 'Federal', state: 'Jigawa', city: 'Babura', aliases: ['FUTB'] },
  { name: 'Federal University of Technology, Ikot Abasi', shortName: 'FUTIA', type: 'Federal', state: 'Akwa Ibom', city: 'Ikot Abasi', aliases: ['FUTIA'] },
  { name: 'Federal University of Agriculture, Zuru', shortName: 'FUAZ', type: 'Federal', state: 'Kebbi', city: 'Zuru', aliases: ['FUAZ'] },
  { name: 'Federal University of Agriculture, Bassambiri', shortName: 'FUAB', type: 'Federal', state: 'Bayelsa', city: 'Nembe' },
  { name: 'Federal University of Transportation, Daura', shortName: 'FUTD (Daura)', type: 'Federal', state: 'Katsina', city: 'Daura' },
  { name: 'David Umahi Federal University of Health Sciences', shortName: 'DUFUHS (Uburu)', type: 'Federal', state: 'Ebonyi', city: 'Ohaozara' },
  { name: 'Admiralty University of Nigeria', shortName: 'ADUN (Ibusa)', type: 'Federal', state: 'Delta', city: 'Oshimili North', aliases: ['ADUN'] },
  { name: 'Federal University of Medicine and Medical Sciences, Abeokuta', shortName: 'FUMMSA', type: 'Federal', state: 'Ogun', city: 'Abeokuta South' },
  { name: 'Federal University of Environment and Technology, Koroma/Tai', shortName: 'FUET (Ogoni)', type: 'Federal', state: 'Rivers', city: 'Tai' },
  { name: 'Federal University of Agriculture and Development Studies, Iragbiji', shortName: 'FUADSI', type: 'Federal', state: 'Osun', city: 'Boripe' },
  { name: 'Federal University of Technology and Environmental Sciences, Iyin-Ekiti', shortName: 'FUTES (Iyin)', type: 'Federal', state: 'Ekiti', city: 'Irepodun/Ifelodun' },
  { name: 'Alvan Ikoku Federal University of Education', shortName: 'AIFUE (Owerri)', type: 'Federal', state: 'Imo', city: 'Owerri Municipal', aliases: ['Alvan Ikoku'] },
  { name: 'Adeyemi Federal University of Education', shortName: 'AFUED (Ondo)', type: 'Federal', state: 'Ondo', city: 'Ondo West', aliases: ['ACE Ondo'] },
  { name: 'Federal University of Education, Zaria', shortName: 'FUEZ (Zaria)', type: 'Federal', state: 'Kaduna', city: 'Zaria' },
  { name: 'Federal University of Education, Kano', shortName: 'FUEK (Kano)', type: 'Federal', state: 'Kano', city: 'Kano Municipal' },
  { name: 'Federal University of Education, Pankshin', shortName: 'FUEP (Pankshin)', type: 'Federal', state: 'Plateau', city: 'Pankshin' },
  { name: 'Tai Solarin Federal University of Education', shortName: 'TASFUED (Ijagun)', type: 'Federal', state: 'Ogun', city: 'Odogbolu', aliases: ['TASUED'] },

  // --- STATE UNIVERSITIES ---
  { name: 'Lagos State University', shortName: 'LASU (Ojo)', type: 'State', state: 'Lagos', city: 'Ojo', aliases: ['LASU'], isPopular: true },
  { name: 'Lagos State University of Science and Technology', shortName: 'LASUSTECH (Ikorodu)', type: 'State', state: 'Lagos', city: 'Ikorodu', aliases: ['LASPOTECH', 'LASUSTECH'], isPopular: true },
  { name: 'Lagos State University of Education', shortName: 'LASUED (Ijanikin)', type: 'State', state: 'Lagos', city: 'Ojo', aliases: ['LASUED'] },
  { name: 'Olabisi Onabanjo University', shortName: 'OOU (Ago-Iwoye)', type: 'State', state: 'Ogun', city: 'Ijebu North', aliases: ['OOU'], isPopular: true },
  { name: 'Tai Solarin University of Education', shortName: 'TASUED (Ijagun)', type: 'State', state: 'Ogun', city: 'Odogbolu', aliases: ['TASUED'] },
  { name: 'Ladoke Akintola University of Technology', shortName: 'LAUTECH (Ogbomoso)', type: 'State', state: 'Oyo', city: 'Ogbomosho North', aliases: ['LAUTECH'], isPopular: true },
  { name: 'Abiola Ajimobi Technical University', shortName: 'Tech-U (Ibadan)', type: 'State', state: 'Oyo', city: 'Ona Ara', aliases: ['First Technical University'] },
  { name: 'Emmanuel Alayande University of Education', shortName: 'EAUED (Oyo)', type: 'State', state: 'Oyo', city: 'Oyo East' },
  { name: 'Osun State University', shortName: 'UNIOSUN', type: 'State', state: 'Osun', city: 'Osogbo', aliases: ['UNIOSUN'], isPopular: true },
  { name: 'University of Ilesa', shortName: 'UNILESA', type: 'State', state: 'Osun', city: 'Ilesa East', aliases: ['UNILESA'] },
  { name: 'Adekunle Ajasin University, Akungba-Akoko', shortName: 'AAUA', type: 'State', state: 'Ondo', city: 'Akoko South-West', aliases: ['AAUA'], isPopular: true },
  { name: 'Olusegun Agagu University of Science and Technology', shortName: 'OAUSTECH (Okitipupa)', type: 'State', state: 'Ondo', city: 'Okitipupa', aliases: ['OSUSTECH'] },
  { name: 'University of Medical Sciences, Ondo', shortName: 'UNIMED (Ondo)', type: 'State', state: 'Ondo', city: 'Ondo West', aliases: ['UNIMED'] },
  { name: 'Ekiti State University', shortName: 'EKSU (Ado-Ekiti)', type: 'State', state: 'Ekiti', city: 'Ado Ekiti', aliases: ['EKSU'], isPopular: true },
  { name: 'Bamidele Olumilua University of Education, Science and Technology', shortName: 'BOUESTI (Ikere)', type: 'State', state: 'Ekiti', city: 'Ikere', aliases: ['BOUESTI'] },
  { name: 'Kwara State University', shortName: 'KWASU (Malete)', type: 'State', state: 'Kwara', city: 'Moro', aliases: ['KWASU'], isPopular: true },
  { name: 'Kwara State University of Education', shortName: 'KWASUED (Ilorin)', type: 'State', state: 'Kwara', city: 'Ilorin South' },
  { name: 'Prince Abubakar Audu University', shortName: 'PAAU (Anyigba)', type: 'State', state: 'Kogi', city: 'Dekina', aliases: ['KSU', 'Kogi State University'] },
  { name: 'Confluence University of Science and Technology', shortName: 'CUSTECH (Osara)', type: 'State', state: 'Kogi', city: 'Adavi', aliases: ['CUSTECH'] },
  { name: 'Kogi State University, Kabba', shortName: 'KSUK (Kabba)', type: 'State', state: 'Kogi', city: 'Kabba/Bunu' },
  { name: 'Rev. Fr. Moses Orshio Adasu University (Benue State University)', shortName: 'BSU (Makurdi)', type: 'State', state: 'Benue', city: 'Makurdi', aliases: ['BSU'], isPopular: true },
  { name: 'Nasarawa State University, Keffi', shortName: 'NSUK (Keffi)', type: 'State', state: 'Nasarawa', city: 'Keffi', aliases: ['NSUK'], isPopular: true },
  { name: 'Ibrahim Badamasi Babangida University', shortName: 'IBBU (Lapai)', type: 'State', state: 'Niger', city: 'Lapai', aliases: ['IBBU'] },
  { name: 'Abdulkadir Kure University, Minna', shortName: 'AKUM (Minna)', type: 'State', state: 'Niger', city: 'Chanchaga' },
  { name: 'Plateau State University, Bokkos', shortName: 'PLASU (Bokkos)', type: 'State', state: 'Plateau', city: 'Bokkos', aliases: ['PLASU'] },
  { name: 'Rivers State University', shortName: 'RSU (Port Harcourt)', type: 'State', state: 'Rivers', city: 'Port Harcourt', aliases: ['RSU', 'UST'], isPopular: true },
  { name: 'Ignatius Ajuru University of Education', shortName: 'IAUE (Rumuolumeni)', type: 'State', state: 'Rivers', city: 'Obio/Akpor', aliases: ['IAUE'] },
  { name: 'Ambrose Alli University', shortName: 'AAU (Ekpoma)', type: 'State', state: 'Edo', city: 'Esan West', aliases: ['AAU'], isPopular: true },
  { name: 'Edo State University, Uzairue', shortName: 'EDSU (Uzairue)', type: 'State', state: 'Edo', city: 'Etsako West', aliases: ['EDSU'] },
  { name: 'Delta State University, Abraka', shortName: 'DELSU (Abraka)', type: 'State', state: 'Delta', city: 'Ethiope East', aliases: ['DELSU'], isPopular: true },
  { name: 'Dennis Osadebay University', shortName: 'DOU (Anwai)', type: 'State', state: 'Delta', city: 'Oshimili South', aliases: ['DOU'] },
  { name: 'Delta State University of Science and Technology', shortName: 'DSUST (Ozoro)', type: 'State', state: 'Delta', city: 'Isoko North', aliases: ['DSUST'] },
  { name: 'University of Delta, Agbor', shortName: 'UNIDEL (Agbor)', type: 'State', state: 'Delta', city: 'Ika South', aliases: ['UNIDEL'] },
  { name: 'Akwa Ibom State University', shortName: 'AKSU', type: 'State', state: 'Akwa Ibom', city: 'Mkpat-Enin', aliases: ['AKSU'] },
  { name: 'University of Cross River State', shortName: 'UNICROSS (Calabar)', type: 'State', state: 'Cross River', city: 'Calabar South', aliases: ['CRUTECH', 'UNICROSS'] },
  { name: 'Niger Delta University', shortName: 'NDU (Amassoma)', type: 'State', state: 'Bayelsa', city: 'Southern Ijaw', aliases: ['NDU'] },
  { name: 'Bayelsa Medical University', shortName: 'BMU (Yenagoa)', type: 'State', state: 'Bayelsa', city: 'Yenagoa', aliases: ['BMU'] },
  { name: 'University of Africa, Toru-Orua', shortName: 'UAT (Toru-Orua)', type: 'State', state: 'Bayelsa', city: 'Sagbama', aliases: ['UAT'] },
  { name: 'Enugu State University of Science and Technology', shortName: 'ESUT', type: 'State', state: 'Enugu', city: 'Nkanu West', aliases: ['ESUT'], isPopular: true },
  { name: 'State University of Medical and Applied Sciences', shortName: 'SUMAS (Igbo-Eno)', type: 'State', state: 'Enugu', city: 'Igbo Eze North', aliases: ['SUMAS'] },
  { name: 'Chukwuemeka Odumegwu Ojukwu University', shortName: 'COOU (Igbariam)', type: 'State', state: 'Anambra', city: 'Anambra East', aliases: ['COOU', 'ANSU'] },
  { name: 'Imo State University', shortName: 'IMSU (Owerri)', type: 'State', state: 'Imo', city: 'Owerri Municipal', aliases: ['IMSU'], isPopular: true },
  { name: 'Kingsley Ozumba Mbadiwe University', shortName: 'KOMU (Ideato)', type: 'State', state: 'Imo', city: 'Ideato South', aliases: ['KOMU'] },
  { name: 'University of Agriculture and Environmental Sciences', shortName: 'UAES (Umuagwo)', type: 'State', state: 'Imo', city: 'Ohaji/Egbema', aliases: ['UAES'] },
  { name: 'Abia State University, Uturu', shortName: 'ABSU (Uturu)', type: 'State', state: 'Abia', city: 'Isuikwuato', aliases: ['ABSU'], isPopular: true },
  { name: 'Ebonyi State University', shortName: 'EBSU (Abakaliki)', type: 'State', state: 'Ebonyi', city: 'Abakaliki', aliases: ['EBSU'] },
  { name: 'Aliko Dangote University of Science and Technology', shortName: 'ADUSTECH (Wudil)', type: 'State', state: 'Kano', city: 'Wudil', aliases: ['KUST'] },
  { name: 'Yusuf Maitama Sule University, Kano', shortName: 'YUMSUK (Kano)', type: 'State', state: 'Kano', city: 'Kano Municipal', aliases: ['NWU'] },
  { name: 'Sa’adatu Rimi University of Education', shortName: 'SRUE (Kano)', type: 'State', state: 'Kano', city: 'Kumbotso' },
  { name: 'Kaduna State University', shortName: 'KASU (Kaduna)', type: 'State', state: 'Kaduna', city: 'Kaduna North', aliases: ['KASU'], isPopular: true },
  { name: 'Umaru Musa Yar’adua University', shortName: 'UMYU (Katsina)', type: 'State', state: 'Katsina', city: 'Batagarawa', aliases: ['UMYU'] },
  { name: 'Sokoto State University', shortName: 'SSU (Sokoto)', type: 'State', state: 'Sokoto', city: 'Wamako', aliases: ['SSU'] },
  { name: 'Shehu Shagari University of Education, Sokoto', shortName: 'SSUES (Sokoto)', type: 'State', state: 'Sokoto', city: 'Sokoto North' },
  { name: 'Kebbi State University of Science and Technology', shortName: 'KSUSTA (Aliero)', type: 'State', state: 'Kebbi', city: 'Aleiro', aliases: ['KSUSTA'] },
  { name: 'Sule Lamido University', shortName: 'SLU (Kafin Hausa)', type: 'State', state: 'Jigawa', city: 'Kafin Hausa', aliases: ['SLU'] },
  { name: 'Zamfara State University, Talata Mafara', shortName: 'ZAMSUT', type: 'State', state: 'Zamfara', city: 'Talata Mafara', aliases: ['ZAMSUT'] },
  { name: 'Sa’adu Zungur University (Bauchi State University)', shortName: 'SAZU (Gadau)', type: 'State', state: 'Bauchi', city: 'Itas/Gadau', aliases: ['BASUG'] },
  { name: 'Borno State University', shortName: 'BOSU (Maiduguri)', type: 'State', state: 'Borno', city: 'Jere', aliases: ['BOSU'] },
  { name: 'Adamawa State University, Mubi', shortName: 'ADSU (Mubi)', type: 'State', state: 'Adamawa', city: 'Mubi North', aliases: ['ADSU'] },
  { name: 'Gombe State University', shortName: 'GSU (Gombe)', type: 'State', state: 'Gombe', city: 'Gombe', aliases: ['GSU'] },
  { name: 'Gombe State University of Science and Technology', shortName: 'GSUST (Kumo)', type: 'State', state: 'Gombe', city: 'Akko' },
  { name: 'Taraba State University, Jalingo', shortName: 'TSU (Jalingo)', type: 'State', state: 'Taraba', city: 'Jalingo', aliases: ['TSU'] },
  { name: 'Yobe State University, Damaturu', shortName: 'YSU (Damaturu)', type: 'State', state: 'Yobe', city: 'Damaturu', aliases: ['YSU'] },
  { name: 'Moshood Abiola University of Science and Technology', shortName: 'MAUSTECH (Abeokuta)', type: 'State', state: 'Ogun', city: 'Abeokuta South' },

  // --- PRIVATE UNIVERSITIES ---
  { name: 'Covenant University', shortName: 'Covenant Univ', type: 'Private', state: 'Ogun', city: 'Ado-Odo/Ota', aliases: ['CU', 'Covenant', 'Canaanland'], isPopular: true },
  { name: 'Babcock University', shortName: 'Babcock (Ilishan)', type: 'Private', state: 'Ogun', city: 'Ikenne', aliases: ['Babcock'], isPopular: true },
  { name: 'Bells University of Technology', shortName: 'BELLSTECH (Ota)', type: 'Private', state: 'Ogun', city: 'Ado-Odo/Ota', aliases: ['Bells'], isPopular: true },
  { name: 'Crawford University', shortName: 'Crawford (Igbesa)', type: 'Private', state: 'Ogun', city: 'Ado-Odo/Ota', isPopular: true },
  { name: 'Crescent University, Abeokuta', shortName: 'CUAB (Abeokuta)', type: 'Private', state: 'Ogun', city: 'Abeokuta North', aliases: ['Crescent'] },
  { name: 'McPherson University', shortName: 'McU (Seriki Sotayo)', type: 'Private', state: 'Ogun', city: 'Obafemi Owode' },
  { name: 'Mountain Top University', shortName: 'MTU (Makogi Oba)', type: 'Private', state: 'Ogun', city: 'Obafemi Owode', aliases: ['MTU'] },
  { name: 'Christopher University', shortName: 'UNICHRIS (Mowe)', type: 'Private', state: 'Ogun', city: 'Obafemi Owode' },
  { name: 'Chrisland University', shortName: 'Chrisland (Abeokuta)', type: 'Private', state: 'Ogun', city: 'Obafemi Owode' },
  { name: 'Hallmark University', shortName: 'Hallmark (Ijebu-Itele)', type: 'Private', state: 'Ogun', city: 'Ijebu East' },
  { name: 'Southwestern University', shortName: 'SWU (Okun-Owa)', type: 'Private', state: 'Ogun', city: 'Odogbolu' },
  { name: 'Trinity University', shortName: 'Trinity (Lagos)', type: 'Private', state: 'Lagos', city: 'Lagos Mainland' },
  { name: 'Pan-Atlantic University', shortName: 'PAU (Ibeju-Lekki)', type: 'Private', state: 'Lagos', city: 'Ibeju-Lekki', aliases: ['PAU', 'LBS'], isPopular: true },
  { name: 'Caleb University', shortName: 'Caleb (Imota)', type: 'Private', state: 'Lagos', city: 'Ikorodu', aliases: ['Caleb'], isPopular: true },
  { name: 'Anchor University', shortName: 'AUL (Ayobo)', type: 'Private', state: 'Lagos', city: 'Alimosho' },
  { name: 'Augustine University', shortName: 'AUI (Ilara-Epe)', type: 'Private', state: 'Lagos', city: 'Epe' },
  { name: 'Eko University of Medical and Health Sciences', shortName: 'EkoUNIMED (Ijanikin)', type: 'Private', state: 'Lagos', city: 'Ojo' },
  { name: 'James Hope University', shortName: 'JHU (Lekki)', type: 'Private', state: 'Lagos', city: 'Eti-Osa' },
  { name: 'Lead City University', shortName: 'LCU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan South-West', aliases: ['Lead City'], isPopular: true },
  { name: 'Ajayi Crowther University', shortName: 'ACU (Oyo)', type: 'Private', state: 'Oyo', city: 'Atiba', aliases: ['ACU'] },
  { name: 'Dominican University, Ibadan', shortName: 'DUI (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ibadan North' },
  { name: 'Dominion University, Ibadan', shortName: 'Dominion (Ibadan)', type: 'Private', state: 'Oyo', city: 'Ona Ara' },
  { name: 'KolaDaisi University', shortName: 'KDU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Akinyele' },
  { name: 'Precious Cornerstone University', shortName: 'PCU (Ibadan)', type: 'Private', state: 'Oyo', city: 'Egbeda' },
  { name: 'Atiba University', shortName: 'Atiba (Oyo)', type: 'Private', state: 'Oyo', city: 'Atiba' },
  { name: 'Bowen University', shortName: 'Bowen (Iwo)', type: 'Private', state: 'Osun', city: 'Iwo', aliases: ['Bowen'], isPopular: true },
  { name: 'Redeemer’s University', shortName: 'RUN (Ede)', type: 'Private', state: 'Osun', city: 'Ede North', aliases: ['RUN'], isPopular: true },
  { name: 'Adeleke University', shortName: 'AU (Ede)', type: 'Private', state: 'Osun', city: 'Ede South', aliases: ['Adeleke'], isPopular: true },
  { name: 'Fountain University', shortName: 'FUO (Osogbo)', type: 'Private', state: 'Osun', city: 'Osogbo' },
  { name: 'Joseph Ayo Babalola University', shortName: 'JABU (Ikeji-Arakeji)', type: 'Private', state: 'Osun', city: 'Oriade', aliases: ['JABU'] },
  { name: 'Kings University', shortName: 'KU (Odeomu)', type: 'Private', state: 'Osun', city: 'Ayedaade' },
  { name: 'Oduduwa University', shortName: 'OUI (Ipetumodu)', type: 'Private', state: 'Osun', city: 'Ife North' },
  { name: 'Westland University', shortName: 'Westland (Iwo)', type: 'Private', state: 'Osun', city: 'Iwo' },
  { name: 'Mercy Medical University', shortName: 'MMU (Iwo)', type: 'Private', state: 'Osun', city: 'Iwo' },
  { name: 'Achievers University', shortName: 'AUO (Owo)', type: 'Private', state: 'Ondo', city: 'Owo' },
  { name: 'Elizade University', shortName: 'EU (Ilara-Mokin)', type: 'Private', state: 'Ondo', city: 'Ifedore', aliases: ['Elizade'] },
  { name: 'Wesley University, Ondo', shortName: 'Wesley (Ondo)', type: 'Private', state: 'Ondo', city: 'Ondo West' },
  { name: 'Afe Babalola University', shortName: 'ABUAD (Ado-Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ado Ekiti', aliases: ['ABUAD'], isPopular: true },
  { name: 'Venite University', shortName: 'Venite (Iloro-Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ijero' },
  { name: 'Nile University of Nigeria', shortName: 'Nile Univ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)', aliases: ['Nile'], isPopular: true },
  { name: 'Baze University', shortName: 'Baze Univ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)', aliases: ['Baze'], isPopular: true },
  { name: 'Veritas University', shortName: 'Veritas (Bwari)', type: 'Private', state: 'Abuja (FCT)', city: 'Bwari', aliases: ['Veritas'], isPopular: true },
  { name: 'African University of Science and Technology', shortName: 'AUST (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)', aliases: ['AUST'] },
  { name: 'Philomath University', shortName: 'Philomath (Kuje)', type: 'Private', state: 'Abuja (FCT)', city: 'Kuje' },
  { name: 'Al-Muhibbah Open University', shortName: 'AOU (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)' },
  { name: 'Miva Open University', shortName: 'Miva (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)', aliases: ['Miva'] },
  { name: 'Iconic Open University', shortName: 'Iconic (Sokoto)', type: 'Private', state: 'Sokoto', city: 'Sokoto North' },
  { name: 'Cosmopolitan University, Abuja', shortName: 'Cosmopolitan (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)' },
  { name: 'Prime University, Kuje', shortName: 'Prime (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Kuje' },
  { name: 'El-Amin University', shortName: 'El-Amin (Minna)', type: 'Private', state: 'Niger', city: 'Chanchaga' },
  { name: 'Landmark University', shortName: 'LMU (Omu-Aran)', type: 'Private', state: 'Kwara', city: 'Irepodun', aliases: ['Landmark'], isPopular: true },
  { name: 'Al-Hikmah University', shortName: 'Al-Hikmah (Ilorin)', type: 'Private', state: 'Kwara', city: 'Ilorin West', isPopular: true },
  { name: 'Crown-Hill University', shortName: 'CHU (Eiyenkorin)', type: 'Private', state: 'Kwara', city: 'Asa', aliases: ['Ojaja University'] },
  { name: 'Summit University, Offa', shortName: 'Summit (Offa)', type: 'Private', state: 'Kwara', city: 'Offa' },
  { name: 'Ahman Pategi University', shortName: 'APU (Patigi)', type: 'Private', state: 'Kwara', city: 'Pategi' },
  { name: 'Thomas Adewumi University', shortName: 'TAU (Oko)', type: 'Private', state: 'Kwara', city: 'Irepodun' },
  { name: 'University of Offa', shortName: 'UNIOFFA', type: 'Private', state: 'Kwara', city: 'Offa' },
  { name: 'Muhammad Kamalud-Deen University', shortName: 'MKU (Ilorin)', type: 'Private', state: 'Kwara', city: 'Ilorin West' },
  { name: 'Salem University', shortName: 'Salem (Lokoja)', type: 'Private', state: 'Kogi', city: 'Lokoja' },
  { name: 'University of Mkar', shortName: 'UMM (Mkar)', type: 'Private', state: 'Benue', city: 'Gboko' },
  { name: 'Bingham University', shortName: 'Bingham (Karu)', type: 'Private', state: 'Nasarawa', city: 'Karu', aliases: ['Bingham'], isPopular: true },
  { name: 'Ave Maria University', shortName: 'Ave Maria (Piyanko)', type: 'Private', state: 'Nasarawa', city: 'Karu' },
  { name: 'Mewar International University', shortName: 'MIU (Masaka)', type: 'Private', state: 'Nasarawa', city: 'Karu' },
  { name: 'Edusoko University, Bida', shortName: 'EUB (Bida)', type: 'Private', state: 'Niger', city: 'Bida' },
  { name: 'Newgate University, Minna', shortName: 'NUM (Minna)', type: 'Private', state: 'Niger', city: 'Chanchaga' },
  { name: 'Karl-Kumm University, Vom', shortName: 'KKU (Vom)', type: 'Private', state: 'Plateau', city: 'Jos South' },
  { name: 'Madonna University', shortName: 'Madonna (Elele)', type: 'Private', state: 'Rivers', city: 'Ikwerre', aliases: ['Madonna'], isPopular: true },
  { name: 'PAMO University of Medical Sciences', shortName: 'PUMS (Port Harcourt)', type: 'Private', state: 'Rivers', city: 'Port Harcourt', aliases: ['PAMO'] },
  { name: 'Wigwe University', shortName: 'Wigwe (Isiokpo)', type: 'Private', state: 'Rivers', city: 'Ikwerre', aliases: ['Wigwe'] },
  { name: 'Igbinedion University, Okada', shortName: 'IUO (Okada)', type: 'Private', state: 'Edo', city: 'Ovia North-East', aliases: ['Igbinedion'], isPopular: true },
  { name: 'Benson Idahosa University', shortName: 'BIU (Benin)', type: 'Private', state: 'Edo', city: 'Oredo', aliases: ['BIU'], isPopular: true },
  { name: 'Wellspring University', shortName: 'Wellspring (Benin)', type: 'Private', state: 'Edo', city: 'Ikpoba Okha' },
  { name: 'Samuel Adegboyega University', shortName: 'SAU (Ogwa)', type: 'Private', state: 'Edo', city: 'Esan West' },
  { name: 'Mudiame University, Irrua', shortName: 'MUI (Irrua)', type: 'Private', state: 'Edo', city: 'Esan Central' },
  { name: 'Lighthouse University, Evbuobanosa', shortName: 'Lighthouse (Edo)', type: 'Private', state: 'Edo', city: 'Orhionmwon' },
  { name: 'Novena University, Ogume', shortName: 'Novena (Ogume)', type: 'Private', state: 'Delta', city: 'Ndokwa West' },
  { name: 'Western Delta University', shortName: 'WDU (Oghara)', type: 'Private', state: 'Delta', city: 'Ethiope West' },
  { name: 'Edwin Clark University', shortName: 'ECU (Kiagbodo)', type: 'Private', state: 'Delta', city: 'Burutu' },
  { name: 'Michael and Cecilia Ibru University', shortName: 'MCIU (Agbarha-Otor)', type: 'Private', state: 'Delta', city: 'Ughelli North' },
  { name: 'Margaret Lawrence University', shortName: 'MLU (Galilee)', type: 'Private', state: 'Delta', city: 'Ika North East' },
  { name: 'Sports University, Idumuje-Ugboko', shortName: 'SUIU (Delta)', type: 'Private', state: 'Delta', city: 'Aniocha North' },
  { name: 'Obong University', shortName: 'Obong (Uyo)', type: 'Private', state: 'Akwa Ibom', city: 'Etim Ekpo' },
  { name: 'Ritman University', shortName: 'Ritman (Ikot Ekpene)', type: 'Private', state: 'Akwa Ibom', city: 'Ikot Ekpene' },
  { name: 'Topfaith University', shortName: 'Topfaith (Mkpatak)', type: 'Private', state: 'Akwa Ibom', city: 'Essien Udim' },
  { name: 'Arthur Jarvis University', shortName: 'AJU (Akpabuyo)', type: 'Private', state: 'Cross River', city: 'Akpabuyo' },
  { name: 'Havilla University, Nde-Ikom', shortName: 'HUNI (Ikom)', type: 'Private', state: 'Cross River', city: 'Ikom' },
  { name: 'Hensard University, Toru-Orua', shortName: 'Hensard (Bayelsa)', type: 'Private', state: 'Bayelsa', city: 'Sagbama' },
  { name: 'Godfrey Okoye University', shortName: 'GOUNI (Enugu)', type: 'Private', state: 'Enugu', city: 'Enugu East', aliases: ['GOUNI'] },
  { name: 'Caritas University', shortName: 'Caritas (Amorji-Nike)', type: 'Private', state: 'Enugu', city: 'Enugu East' },
  { name: 'Coal City University', shortName: 'CCU (Enugu)', type: 'Private', state: 'Enugu', city: 'Enugu East' },
  { name: 'Renaissance University', shortName: 'RNU (Ugbawka)', type: 'Private', state: 'Enugu', city: 'Nkanu East' },
  { name: 'Spiritan University, Nneochi', shortName: 'SUN (Nneochi)', type: 'Private', state: 'Abia', city: 'Umu Nneochi' },
  { name: 'Paul University, Awka', shortName: 'Paul Univ (Awka)', type: 'Private', state: 'Anambra', city: 'Awka South' },
  { name: 'Tansian University, Umunya', shortName: 'Tansian (Umunya)', type: 'Private', state: 'Anambra', city: 'Oyi' },
  { name: 'Legacy University, Okija', shortName: 'Legacy (Okija)', type: 'Private', state: 'Anambra', city: 'Ihiala' },
  { name: 'Peter University, Achina-Onneh', shortName: 'Peter Univ (Anambra)', type: 'Private', state: 'Anambra', city: 'Aguata' },
  { name: 'Shanahan University, Onitsha', shortName: 'Shanahan (Onitsha)', type: 'Private', state: 'Anambra', city: 'Onitsha North' },
  { name: 'Hezekiah University, Umudi', shortName: 'UNIHEZ (Umudi)', type: 'Private', state: 'Imo', city: 'Nkwerre' },
  { name: 'Claretian University of Nigeria', shortName: 'CUN (Nekede)', type: 'Private', state: 'Imo', city: 'Owerri West' },
  { name: 'Gregory University, Uturu', shortName: 'GUU (Uturu)', type: 'Private', state: 'Abia', city: 'Isuikwuato', aliases: ['Gregory'], isPopular: true },
  { name: 'Rhema University, Aba', shortName: 'Rhema (Aba)', type: 'Private', state: 'Abia', city: 'Aba North' },
  { name: 'Clifford University, Owerrinta', shortName: 'CLU (Owerrinta)', type: 'Private', state: 'Abia', city: 'Isiala Ngwa South' },
  { name: 'Amadeus University, Amizi', shortName: 'Amadeus (Abia)', type: 'Private', state: 'Abia', city: 'Ikwuano' },
  { name: 'Evangel University, Akaeze', shortName: 'EUA (Akaeze)', type: 'Private', state: 'Ebonyi', city: 'Ivo' },
  { name: 'Skyline University Nigeria', shortName: 'SUN (Kano)', type: 'Private', state: 'Kano', city: 'Nasarawa', aliases: ['Skyline'] },
  { name: 'Capital City University, Kano', shortName: 'CCUK (Kano)', type: 'Private', state: 'Kano', city: 'Nasarawa' },
  { name: 'Khalifa Isyaku Rabiu University', shortName: 'KHAIRUN (Kano)', type: 'Private', state: 'Kano', city: 'Kano Municipal' },
  { name: 'Maryam Abacha American University of Nigeria', shortName: 'MAAUN (Kano)', type: 'Private', state: 'Kano', city: 'Nasarawa', aliases: ['MAAUN'], isPopular: true },
  { name: 'Baba-Ahmed University, Kano', shortName: 'BAU (Kano)', type: 'Private', state: 'Kano', city: 'Tarauni' },
  { name: 'Azman University, Kano', shortName: 'Azman (Kano)', type: 'Private', state: 'Kano', city: 'Kano Municipal' },
  { name: 'Greenfield University, Kaduna', shortName: 'GFU (Kaduna)', type: 'Private', state: 'Kaduna', city: 'Chikun' },
  { name: 'Nok University, Kachia', shortName: 'NOK (Kachia)', type: 'Private', state: 'Kaduna', city: 'Kachia' },
  { name: 'Al-Qalam University, Katsina', shortName: 'AUK (Katsina)', type: 'Private', state: 'Katsina', city: 'Katsina' },
  { name: 'Khadija University, Majia', shortName: 'KUM (Majia)', type: 'Private', state: 'Jigawa', city: 'Taura' },
  { name: 'American University of Nigeria', shortName: 'AUN (Yola)', type: 'Private', state: 'Adamawa', city: 'Yola South', aliases: ['AUN'], isPopular: true },
  { name: 'Al-Ansar University, Maiduguri', shortName: 'AUM (Maiduguri)', type: 'Private', state: 'Borno', city: 'Maiduguri' },
  { name: 'North-Eastern University, Gombe', shortName: 'NEU (Gombe)', type: 'Private', state: 'Gombe', city: 'Gombe' },
  { name: 'Kwararafa University, Wukari', shortName: 'KUW (Wukari)', type: 'Private', state: 'Taraba', city: 'Wukari' },
  { name: 'Gerar University of Medical Sciences', shortName: 'GUMED (Imope)', type: 'Private', state: 'Ogun', city: 'Ijebu North' },
  { name: 'Saisa University of Medical Sciences and Technology', shortName: 'SUMST (Sokoto)', type: 'Private', state: 'Sokoto', city: 'Sokoto South' },
  { name: 'Rayhaan University, Birnin Kebbi', shortName: 'Rayhaan (Kebbi)', type: 'Private', state: 'Kebbi', city: 'Birnin Kebbi' },
  { name: 'Huda University, Gusau', shortName: 'Huda (Gusau)', type: 'Private', state: 'Zamfara', city: 'Gusau' },
  { name: 'Franco-British International University', shortName: 'FBIU (Kaduna)', type: 'Private', state: 'Kaduna', city: 'Kaduna North' },
  { name: 'Canadian University of Nigeria', shortName: 'CUN (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)' },
  { name: 'European University of Nigeria', shortName: 'EUN (Duboyi)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)' },
  { name: 'Amaj University, Abuja', shortName: 'AMAJ (Abuja)', type: 'Private', state: 'Abuja (FCT)', city: 'Abuja Municipal (AMAC)' },
  { name: 'Lux Mundi University, Umuahia', shortName: 'LMU (Umuahia)', type: 'Private', state: 'Abia', city: 'Umuahia South' },
  { name: 'Maranatha University, Mgbidi', shortName: 'Maranatha (Imo)', type: 'Private', state: 'Imo', city: 'Oru West' },
  { name: 'Vision University, Ikogosi', shortName: 'Vision (Ekiti)', type: 'Private', state: 'Ekiti', city: 'Ekiti West' },
  { name: 'Hillside University of Science and Technology', shortName: 'HUST (Okemesi)', type: 'Private', state: 'Ekiti', city: 'Ekiti West' },
  { name: 'University on the Niger, Umunya', shortName: 'UNINIGER (Umunya)', type: 'Private', state: 'Anambra', city: 'Oyi' },
  { name: 'Azariah University, Port Harcourt', shortName: 'Azariah (PH)', type: 'Private', state: 'Rivers', city: 'Port Harcourt' },
  { name: 'Jewel University, Gombe', shortName: 'Jewel (Gombe)', type: 'Private', state: 'Gombe', city: 'Gombe' },
  { name: 'Sam Maris University, Supare', shortName: 'SMU (Supare)', type: 'Private', state: 'Ondo', city: 'Akoko South-West' },
  { name: 'Aletheia University, Ago-Iwoye', shortName: 'Aletheia (Ogun)', type: 'Private', state: 'Ogun', city: 'Ijebu North' },
  { name: 'Phoenix University, Agwada', shortName: 'Phoenix (Nasarawa)', type: 'Private', state: 'Nasarawa', city: 'Kokona' },
];

export const POPULAR_NIGERIAN_UNIVERSITIES: NigerianUniversity[] = NIGERIAN_UNIVERSITIES.filter(
  u => Boolean(u.isPopular)
);

export function findNigerianUniversity(value?: string | null): NigerianUniversity | undefined {
  const clean = (value || '').trim().toLowerCase();
  if (!clean) return undefined;
  if (clean === 'unilag (akoka)' || clean === 'university of lagos (akoka)') {
    return NIGERIAN_UNIVERSITIES.find(u => u.shortName === 'UNILAG');
  }
  return NIGERIAN_UNIVERSITIES.find(
    u =>
      u.shortName.toLowerCase() === clean ||
      u.name.toLowerCase() === clean ||
      (u.aliases && u.aliases.some(a => a.toLowerCase() === clean))
  );
}
