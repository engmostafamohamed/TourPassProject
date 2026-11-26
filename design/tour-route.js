// Geographic route data for live trip tracking.
// PLACES: real lon/lat so the drawn map is geographically honest.
// ROUTES: one entry per programme, aligned by index to that programme's `plan`
// array in tour-data.js. `via` are intermediate points used only for drawing
// the leg that arrives at that stop (the Nile bends, the desert convoy road).

export const PLACES = {
  cairo: { lon: 31.24, lat: 30.06, en: 'Cairo', ar: 'القاهرة' },
  giza: { lon: 31.13, lat: 29.98, en: 'Giza', ar: 'الجيزة' },
  luxor: { lon: 32.64, lat: 25.69, en: 'Luxor', ar: 'الأقصر' },
  edfu: { lon: 32.87, lat: 24.98, en: 'Edfu', ar: 'إدفو' },
  komombo: { lon: 32.93, lat: 24.47, en: 'Kom Ombo', ar: 'كوم أمبو' },
  aswan: { lon: 32.9, lat: 24.09, en: 'Aswan', ar: 'أسوان' },
  abusimbel: { lon: 31.63, lat: 22.34, en: 'Abu Simbel', ar: 'أبو سمبل' },
  hurghada: { lon: 33.81, lat: 27.26, en: 'Hurghada', ar: 'الغردقة' },
  hurghadaair: { lon: 33.8, lat: 27.17, en: 'Hurghada International', ar: 'مطار الغردقة' },
  sharm: { lon: 34.33, lat: 27.91, en: 'Sharm El Sheikh', ar: 'شرم الشيخ' },
  dahab: { lon: 34.51, lat: 28.5, en: 'Dahab', ar: 'دهب' },
  bluehole: { lon: 34.537, lat: 28.572, en: 'Blue Hole', ar: 'البلو هول' },
  abugalum: { lon: 34.545, lat: 28.64, en: 'Abu Galum', ar: 'أبو جالوم' },
  marsa: { lon: 34.9, lat: 25.07, en: 'Marsa Alam', ar: 'مرسى علم' },
  alex: { lon: 29.92, lat: 31.2, en: 'Alexandria', ar: 'الإسكندرية' },
  siwa: { lon: 25.52, lat: 29.2, en: 'Siwa', ar: 'سيوة' }
};

export const ROUTES = {
  eg11: [
    { place: 'giza', acts: {
      en: ['Plateau at opening time', 'Khafre chamber ticket', 'Grand Egyptian Museum', 'Old Cairo walk'],
      ar: ['الهضبة عند الفتح', 'تذكرة غرفة خفرع', 'المتحف المصري الكبير', 'تمشية في القاهرة القديمة'] } },
    { place: 'luxor', acts: {
      en: ['Karnak in late light', 'Luxor Temple after dark', 'Board the boat'],
      ar: ['الكرنك في ضوء العصر', 'معبد الأقصر بعد المغرب', 'الصعود إلى الباخرة'] } },
    { place: 'aswan', via: [[32.87, 24.98], [32.93, 24.47]], acts: {
      en: ['Valley of the Kings', 'Edfu from the mooring', 'Kom Ombo at sunset', 'Philae by motorboat'],
      ar: ['وادي الملوك', 'إدفو من المرسى', 'كوم أمبو عند الغروب', 'فيلة بلنش'] } },
    { place: 'abusimbel', via: [[32.1, 23.2]], acts: {
      en: ['04:00 convoy', 'Both temples', 'Back by lunch'],
      ar: ['قافلة الرابعة صباحًا', 'المعبدان', 'العودة قبل الغداء'] } },
    { place: 'hurghada', via: [[33.2, 25.6]], acts: {
      en: ['Full reef day', 'Two open days', 'Nothing scheduled'],
      ar: ['يوم كامل على الشعاب', 'يومان مفتوحان', 'بلا جدول'] } },
    { place: 'hurghadaair', acts: {
      en: ['Airport transfer', 'Guide waits at security'],
      ar: ['انتقال المطار', 'المرشد ينتظر عند الأمن'] } }
  ],
  dahabday: [
    { place: 'dahab', acts: {
      en: ['Hotel pickup', 'Gear check'],
      ar: ['الانطلاق من الفندق', 'مراجعة المعدات'] } },
    { place: 'bluehole', acts: {
      en: ['Snorkel the rim', 'Coral wall', 'Shade break'],
      ar: ['غطس على الحافة', 'حائط الشعاب', 'استراحة في الظل'] } },
    { place: 'abugalum', acts: {
      en: ['Camel along the coast', 'Lunch at the camp', 'Back before sunset'],
      ar: ['جمال على الساحل', 'غداء في المخيم', 'العودة قبل الغروب'] } }
  ]
};

// Coastlines and the Nile, as lon/lat polylines — projected with the same
// transform as the route so the backdrop stays true to the markers.
export const NILE = [
  [31.0, 31.45], [31.15, 30.6], [31.22, 30.05], [31.3, 29.3], [31.1, 28.4],
  [30.85, 27.7], [31.25, 26.95], [32.1, 26.2], [32.65, 25.7], [32.87, 25.0],
  [32.9, 24.4], [32.88, 24.09], [32.4, 23.5], [31.8, 23.0], [31.6, 22.34]
];

export const RED_SEA = [
  [32.55, 29.95], [32.75, 29.4], [33.2, 28.5], [33.6, 27.8], [33.85, 27.2],
  [34.3, 26.3], [34.9, 25.1], [35.5, 23.9], [36.2, 22.4], [36.6, 21.4],
  [38.0, 5.0], [60.0, 5.0], [60.0, 30.4], [35.6, 28.1], [34.9, 29.3],
  [34.72, 30.6], [34.36, 30.55], [34.44, 29.9], [34.52, 29.35], [34.58, 28.95],
  [34.62, 28.62], [34.64, 28.42], [34.58, 28.12], [34.35, 27.92],
  [33.6, 27.7], [33.35, 28.6], [33.0, 29.4], [32.86, 30.6], [32.5, 30.9]
];

export const MED = [
  [0.0, 55.0], [60.0, 55.0], [60.0, 31.6], [34.2, 31.35], [32.3, 31.25],
  [31.6, 31.55], [30.9, 31.5], [29.9, 31.25], [27.5, 31.3], [25.1, 31.6],
  [22.0, 32.4], [10.0, 33.4], [0.0, 34.0]
];
