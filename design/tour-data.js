export const BASE_CITIES = [
  { id: 'cairo', en: 'Cairo', ar: 'القاهرة' },
  { id: 'giza', en: 'Giza', ar: 'الجيزة' },
  { id: 'luxor', en: 'Luxor', ar: 'الأقصر' },
  { id: 'aswan', en: 'Aswan', ar: 'أسوان' },
  { id: 'hurghada', en: 'Hurghada', ar: 'الغردقة' },
  { id: 'sharm', en: 'Sharm El Sheikh', ar: 'شرم الشيخ' },
  { id: 'marsa', en: 'Marsa Alam', ar: 'مرسى علم' },
  { id: 'alex', en: 'Alexandria', ar: 'الإسكندرية' },
  { id: 'siwa', en: 'Siwa', ar: 'سيوة' },
  { id: 'dahab', en: 'Dahab', ar: 'دهب' }
];

// The three things you can book. `id` stays as it was so existing programme
// records need no edit; the labels are the customer-facing category names.
export const TYPES = [
  { id: 'package', en: 'Packages', ar: 'باقات', noteEn: 'Several days, hotels included', noteAr: 'عدة أيام بالفنادق' },
  { id: 'route', en: 'Programs', ar: 'برامج', noteEn: 'City to city, with the nights on the way', noteAr: 'من مدينة إلى مدينة بليالي الطريق' },
  { id: 'day', en: 'Trips', ar: 'رحلات', noteEn: 'One day out and back', noteAr: 'يوم واحد ذهابًا وعودة' }
];

// Price bands, used by both the site and the app.
export const BANDS = [
  { id: 'all', min: 0, max: 99999, en: 'Any price', ar: 'أي سعر' },
  { id: 'b1', min: 0, max: 100, en: 'Under $100', ar: 'أقل من ١٠٠ دولار' },
  { id: 'b2', min: 100, max: 400, en: '$100 – $400', ar: '١٠٠ – ٤٠٠ دولار' },
  { id: 'b3', min: 400, max: 800, en: '$400 – $800', ar: '٤٠٠ – ٨٠٠ دولار' },
  { id: 'b4', min: 800, max: 99999, en: '$800 and up', ar: '٨٠٠ دولار وأكثر' }
];

export const BASE_PROGRAMS = [
  {
    id: 'eg11', type: 'package', cities: ['cairo', 'giza', 'luxor', 'aswan', 'hurghada'],
    price: 1340, rating: '4.9', reviews: 212, tone: '#E4F79B', featured: true,
    en: {
      title: 'Egypt in 11 days, airport to airport', dur: '11 days',
      blurb: 'Cairo, the Nile Valley and three nights on the Red Sea. One operator, one guide team, every transfer and ticket already paid for.',
      highlights: ['Giza plateau at opening time', 'Nile cruise from Luxor to Aswan', 'Abu Simbel before the heat', 'Red Sea finish in Hurghada'],
      includes: ['Named hotels, not "4-star or similar"', 'Two domestic flights and every transfer', 'Egyptologist guide throughout', 'Every entrance ticket and permit'],
      plan: [
        { d: 'Days 1–2', t: 'Cairo and Giza', b: 'Airport pickup, the plateau at opening time, the Grand Egyptian Museum the next morning.' },
        { d: 'Day 3', t: 'Fly to Luxor', b: 'Morning flight, Karnak in late-afternoon light, board the boat before dinner.' },
        { d: 'Days 4–6', t: 'Cruise to Aswan', b: 'Valley of the Kings, then Edfu and Kom Ombo from the mooring, Philae by motorboat.' },
        { d: 'Day 7', t: 'Abu Simbel', b: 'Convoy leaves at 04:00, back in Aswan by lunch, the afternoon is yours.' },
        { d: 'Days 8–10', t: 'Hurghada', b: 'Transfer to the coast, one full reef day, two days with nothing scheduled.' },
        { d: 'Day 11', t: 'Departure', b: 'Transfer to Hurghada International three hours before your flight.' }
      ]
    },
    ar: {
      title: 'مصر في ١١ يومًا، من المطار إلى المطار', dur: '١١ يومًا',
      blurb: 'القاهرة ووادي النيل وثلاث ليالٍ على البحر الأحمر. مشغّل واحد وفريق مرشدين واحد، وكل الانتقالات والتذاكر مدفوعة مسبقًا.',
      highlights: ['هضبة الجيزة عند الفتح', 'رحلة نيلية من الأقصر إلى أسوان', 'أبو سمبل قبل اشتداد الحر', 'ختام على البحر الأحمر في الغردقة'],
      includes: ['فنادق محددة بالاسم، لا «أربع نجوم أو ما يعادلها»', 'رحلتان داخليتان وكل الانتقالات', 'مرشد آثار طوال البرنامج', 'كل تذاكر الدخول والتصاريح'],
      plan: [
        { d: 'اليوم ١–٢', t: 'القاهرة والجيزة', b: 'استقبال من المطار، الهضبة عند الفتح، والمتحف المصري الكبير في صباح اليوم التالي.' },
        { d: 'اليوم ٣', t: 'الطيران إلى الأقصر', b: 'رحلة صباحية، الكرنك في ضوء العصر، ثم الصعود إلى الباخرة قبل العشاء.' },
        { d: 'اليوم ٤–٦', t: 'الإبحار إلى أسوان', b: 'وادي الملوك، ثم إدفو وكوم أمبو من المرسى، وفيلة بقارب صغير.' },
        { d: 'اليوم ٧', t: 'أبو سمبل', b: 'القافلة تتحرك الساعة ٤ فجرًا، والعودة إلى أسوان قبل الغداء.' },
        { d: 'اليوم ٨–١٠', t: 'الغردقة', b: 'انتقال إلى الساحل، يوم كامل على الشعاب، ويومان دون أي برنامج.' },
        { d: 'اليوم ١١', t: 'المغادرة', b: 'انتقال إلى مطار الغردقة الدولي قبل موعد الرحلة بثلاث ساعات.' }
      ]
    }
  },
  {
    id: 'luxaswan5', type: 'package', cities: ['luxor', 'aswan'],
    price: 690, rating: '4.9', reviews: 128, tone: '#CFF2ED', featured: true,
    en: {
      title: 'Luxor and Aswan, airport to airport', dur: '5 days',
      blurb: 'Meet at Luxor arrivals, four nights on the Nile, Abu Simbel at dawn, return transfer on day five.',
      highlights: ['Karnak after the buses leave', 'Three tombs in the Valley of the Kings', 'Felucca at sunset', 'Abu Simbel at first light'],
      includes: ['Four nights, both hotels named', 'Guide, driver and vehicle', 'All entrance tickets', 'Airport transfers both ends'],
      plan: [
        { d: 'Day 1', t: 'Arrival, Karnak', b: 'Met inside arrivals with a name sign, hotel check-in, Karnak an hour before closing.' },
        { d: 'Day 2', t: 'West Bank', b: 'Valley of the Kings, Hatshepsut, the Colossi, back by early afternoon.' },
        { d: 'Day 3', t: 'Edfu and Kom Ombo', b: 'Two temples on the road south, arriving in Aswan for sunset.' },
        { d: 'Day 4', t: 'Abu Simbel', b: 'Early convoy, then Philae and a felucca on the way back.' },
        { d: 'Day 5', t: 'Departure', b: 'Transfer to Aswan International, or onward to your next city.' }
      ]
    },
    ar: {
      title: 'الأقصر وأسوان، من المطار إلى المطار', dur: '٥ أيام',
      blurb: 'الاستقبال في صالة وصول الأقصر، أربع ليالٍ على النيل، أبو سمبل عند الفجر، والانتقال للمغادرة في اليوم الخامس.',
      highlights: ['الكرنك بعد مغادرة الحافلات', 'ثلاث مقابر في وادي الملوك', 'فلوكة عند الغروب', 'أبو سمبل مع أول ضوء'],
      includes: ['أربع ليالٍ في فندقين محددين بالاسم', 'مرشد وسائق وسيارة', 'كل تذاكر الدخول', 'انتقالات المطار ذهابًا وإيابًا'],
      plan: [
        { d: 'اليوم ١', t: 'الوصول والكرنك', b: 'استقبال داخل صالة الوصول، تسجيل الدخول، ثم الكرنك قبل الإغلاق بساعة.' },
        { d: 'اليوم ٢', t: 'البر الغربي', b: 'وادي الملوك ومعبد حتشبسوت وتمثالا ممنون، والعودة بعد الظهر.' },
        { d: 'اليوم ٣', t: 'إدفو وكوم أمبو', b: 'معبدان على الطريق جنوبًا، والوصول إلى أسوان عند الغروب.' },
        { d: 'اليوم ٤', t: 'أبو سمبل', b: 'قافلة مبكرة، ثم فيلة وفلوكة في طريق العودة.' },
        { d: 'اليوم ٥', t: 'المغادرة', b: 'انتقال إلى مطار أسوان الدولي أو إلى وجهتك التالية.' }
      ]
    }
  },
  {
    id: 'cruise', type: 'route', from: 'luxor', to: 'aswan', cities: ['luxor', 'aswan'],
    price: 780, rating: '4.9', reviews: 96, tone: '#D8E4F5',
    en: {
      title: 'Nile cruise, Luxor to Aswan', dur: '5 days',
      blurb: 'Five days on the water, with every temple within walking distance of the mooring.',
      highlights: ['Same cabin for four nights', 'Edfu and Kom Ombo on foot', 'Sun deck between sites', 'Ends in Aswan, not back where you started'],
      includes: ['Full board on the boat', 'Egyptologist on every excursion', 'All temple tickets', 'Transfer from Luxor airport'],
      plan: [
        { d: 'Day 1', t: 'Board at Luxor', b: 'Embarkation from 12:00, Karnak and Luxor Temple in the afternoon.' },
        { d: 'Day 2', t: 'West Bank, sail south', b: 'Tombs in the morning, the boat casts off after lunch.' },
        { d: 'Day 3', t: 'Edfu and Kom Ombo', b: 'Both temples are a short walk from where the boat ties up.' },
        { d: 'Day 4', t: 'Aswan', b: 'Philae, the High Dam and the unfinished obelisk.' },
        { d: 'Day 5', t: 'Disembark', b: 'Breakfast on board, then transfer to the airport or your hotel.' }
      ]
    },
    ar: {
      title: 'رحلة نيلية من الأقصر إلى أسوان', dur: '٥ أيام',
      blurb: 'خمسة أيام على الماء، وكل معبد على بعد خطوات من المرسى.',
      highlights: ['نفس الكابينة أربع ليالٍ', 'إدفو وكوم أمبو سيرًا', 'سطح شمسي بين المزارات', 'تنتهي في أسوان لا حيث بدأت'],
      includes: ['إقامة كاملة على الباخرة', 'مرشد آثار في كل جولة', 'كل تذاكر المعابد', 'انتقال من مطار الأقصر'],
      plan: [
        { d: 'اليوم ١', t: 'الصعود في الأقصر', b: 'الصعود من الظهر، والكرنك ومعبد الأقصر بعد الظهر.' },
        { d: 'اليوم ٢', t: 'البر الغربي والإبحار', b: 'المقابر صباحًا، والباخرة تتحرك بعد الغداء.' },
        { d: 'اليوم ٣', t: 'إدفو وكوم أمبو', b: 'المعبدان على مسافة قصيرة من مكان رسو الباخرة.' },
        { d: 'اليوم ٤', t: 'أسوان', b: 'فيلة والسد العالي والمسلة الناقصة.' },
        { d: 'اليوم ٥', t: 'النزول', b: 'الإفطار على الباخرة ثم الانتقال إلى المطار أو الفندق.' }
      ]
    }
  },
  {
    id: 'cairo4', type: 'package', cities: ['cairo', 'giza'],
    price: 520, rating: '4.8', reviews: 341, tone: '#E7DBF7', featured: true,
    en: {
      title: 'Cairo and Giza in four days', dur: '4 days',
      blurb: 'The plateau, the new museum, Saqqara and Islamic Cairo, with a guide who is an Egyptologist rather than a driver with a script.',
      highlights: ['Giza before the coaches', 'Grand Egyptian Museum', 'Saqqara and Dahshur', 'Khan el-Khalili at night'],
      includes: ['Three nights in Giza or Zamalek', 'Guide and air-conditioned vehicle', 'All entrance tickets', 'Airport transfers'],
      plan: [
        { d: 'Day 1', t: 'Arrival', b: 'Airport pickup, hotel check-in, evening walk through Khan el-Khalili.' },
        { d: 'Day 2', t: 'The plateau', b: 'Gates at opening, the three pyramids, the Sphinx and a chamber ticket if you want one.' },
        { d: 'Day 3', t: 'Museum and Saqqara', b: 'The Grand Egyptian Museum in the morning, the step pyramid after lunch.' },
        { d: 'Day 4', t: 'Old Cairo, departure', b: 'The Hanging Church and Ben Ezra, then transfer to the airport.' }
      ]
    },
    ar: {
      title: 'القاهرة والجيزة في أربعة أيام', dur: '٤ أيام',
      blurb: 'الهضبة والمتحف الجديد وسقارة والقاهرة الإسلامية، مع مرشد آثار حقيقي لا سائق يحفظ نصًا.',
      highlights: ['الجيزة قبل وصول الحافلات', 'المتحف المصري الكبير', 'سقارة ودهشور', 'خان الخليلي ليلًا'],
      includes: ['ثلاث ليالٍ في الجيزة أو الزمالك', 'مرشد وسيارة مكيفة', 'كل تذاكر الدخول', 'انتقالات المطار'],
      plan: [
        { d: 'اليوم ١', t: 'الوصول', b: 'استقبال من المطار، تسجيل الدخول، وجولة مسائية في خان الخليلي.' },
        { d: 'اليوم ٢', t: 'الهضبة', b: 'الدخول عند الفتح، الأهرامات الثلاثة وأبو الهول، وتذكرة الغرفة الداخلية إن رغبت.' },
        { d: 'اليوم ٣', t: 'المتحف وسقارة', b: 'المتحف المصري الكبير صباحًا، والهرم المدرج بعد الغداء.' },
        { d: 'اليوم ٤', t: 'مصر القديمة والمغادرة', b: 'الكنيسة المعلقة ومعبد بن عزرا، ثم الانتقال إلى المطار.' }
      ]
    }
  },
  {
    id: 'whitedesert', type: 'package', cities: ['cairo'],
    price: 180, rating: '4.9', reviews: 94, tone: '#F6DCCB',
    en: {
      title: 'White Desert overnight safari', dur: '2 days',
      blurb: '4x4 from Bahariya, sunset over the chalk formations, camp dinner, sunrise before anyone else arrives.',
      highlights: ['Black Desert on the way in', 'Crystal Mountain', 'Camp under the chalk', 'Sunrise with no one there'],
      includes: ['4x4 and desert driver', 'All camping equipment', 'Dinner and breakfast', 'Pickup from Cairo'],
      plan: [
        { d: 'Day 1', t: 'Cairo to Bahariya', b: 'Early road transfer, lunch in the oasis, into the Black Desert by mid-afternoon.' },
        { d: 'Night', t: 'Camp', b: 'Dinner cooked at the camp, no generator, no light pollution.' },
        { d: 'Day 2', t: 'Sunrise, return', b: 'The formations at first light, then the road back to Cairo by evening.' }
      ]
    },
    ar: {
      title: 'سفاري الصحراء البيضاء بمبيت', dur: 'يومان',
      blurb: 'سيارة دفع رباعي من الباويطي، غروب فوق التكوينات الطباشيرية، عشاء في المخيم، وشروق قبل وصول أي أحد.',
      highlights: ['الصحراء السوداء في الطريق', 'جبل الكريستال', 'مبيت تحت التكوينات', 'شروق بلا زحام'],
      includes: ['سيارة دفع رباعي وسائق صحراوي', 'كل معدات التخييم', 'العشاء والإفطار', 'الانتقال من القاهرة'],
      plan: [
        { d: 'اليوم ١', t: 'من القاهرة إلى الواحات', b: 'انتقال مبكر، غداء في الواحة، ودخول الصحراء السوداء بعد الظهر.' },
        { d: 'الليلة', t: 'المخيم', b: 'عشاء يُطهى في المخيم، بلا مولدات ولا تلوث ضوئي.' },
        { d: 'اليوم ٢', t: 'الشروق والعودة', b: 'التكوينات مع أول ضوء، ثم الطريق إلى القاهرة مساءً.' }
      ]
    }
  },
  {
    id: 'siwa3', type: 'package', cities: ['siwa'],
    price: 340, rating: '4.9', reviews: 61, tone: '#CFF2ED',
    en: {
      title: 'Siwa Oasis, three days', dur: '3 days',
      blurb: 'Salt lakes, the Shali fortress and the Great Sand Sea, eight hours from the coast and worth every one of them.',
      highlights: ['Salt pools at Bir Wahed', 'Shali fortress at sunset', 'Cleopatra spring', 'Sandboarding in the Great Sand Sea'],
      includes: ['Two nights in a mudbrick lodge', 'All desert transport', 'Guide from Siwa', 'Breakfast and one dinner'],
      plan: [
        { d: 'Day 1', t: 'Arrival', b: 'Transfer from Marsa Matrouh or Cairo, afternoon at the Shali ruins.' },
        { d: 'Day 2', t: 'Sand sea', b: 'Fossils, hot spring, sandboarding, sunset over the dunes.' },
        { d: 'Day 3', t: 'Springs, departure', b: 'Cleopatra spring and the salt lakes before the road back.' }
      ]
    },
    ar: {
      title: 'واحة سيوة، ثلاثة أيام', dur: '٣ أيام',
      blurb: 'بحيرات الملح وقلعة شالي وبحر الرمال الأعظم، على بعد ثماني ساعات من الساحل وتستحق كل ساعة منها.',
      highlights: ['برك الملح في بئر وحيد', 'قلعة شالي عند الغروب', 'عين كليوباترا', 'التزلج على الرمال'],
      includes: ['ليلتان في نزل من الطوب الطيني', 'كل التنقلات الصحراوية', 'مرشد من أهل سيوة', 'الإفطار وعشاء واحد'],
      plan: [
        { d: 'اليوم ١', t: 'الوصول', b: 'انتقال من مرسى مطروح أو القاهرة، وبعد الظهر في أطلال شالي.' },
        { d: 'اليوم ٢', t: 'بحر الرمال', b: 'حفريات وعين ساخنة وتزلج على الرمال وغروب فوق الكثبان.' },
        { d: 'اليوم ٣', t: 'العيون والمغادرة', b: 'عين كليوباترا وبحيرات الملح قبل طريق العودة.' }
      ]
    }
  },
  {
    id: 'abusimbel', type: 'day', cities: ['aswan'],
    price: 95, rating: '4.9', reviews: 487, tone: '#E4F79B',
    en: {
      title: 'Abu Simbel at dawn, from Aswan', dur: '12 hours',
      blurb: 'Hotel pickup at 03:30, three hours south, and the facade with the light still low on it.',
      highlights: ['Both temples', 'Back in Aswan by lunch', 'Air-conditioned vehicle', 'Guide at the site'],
      includes: ['Hotel pickup and drop-off', 'Entrance tickets', 'Egyptologist guide', 'Water on board'],
      plan: [
        { d: '03:30', t: 'Pickup', b: 'From your Aswan hotel, joining the road convoy south.' },
        { d: '07:00', t: 'Abu Simbel', b: 'Two hours at the Great Temple and the Temple of Nefertari.' },
        { d: '13:00', t: 'Back in Aswan', b: 'Dropped at your hotel with the afternoon free.' }
      ]
    },
    ar: {
      title: 'أبو سمبل عند الفجر، من أسوان', dur: '١٢ ساعة',
      blurb: 'استقبال من الفندق ٣:٣٠ فجرًا، ثلاث ساعات جنوبًا، والواجهة والضوء ما زال منخفضًا عليها.',
      highlights: ['المعبدان', 'العودة إلى أسوان قبل الغداء', 'سيارة مكيفة', 'مرشد في الموقع'],
      includes: ['انتقال من وإلى الفندق', 'تذاكر الدخول', 'مرشد آثار', 'مياه داخل السيارة'],
      plan: [
        { d: '٣:٣٠', t: 'الانطلاق', b: 'من فندقك في أسوان مع القافلة المتجهة جنوبًا.' },
        { d: '٧:٠٠', t: 'أبو سمبل', b: 'ساعتان في المعبد الكبير ومعبد نفرتاري.' },
        { d: '١:٠٠', t: 'العودة', b: 'التوصيل إلى الفندق وبقية اليوم حرة.' }
      ]
    }
  },
  {
    id: 'giftun', type: 'day', cities: ['hurghada'],
    price: 42, rating: '4.8', reviews: 642, tone: '#CFF2ED', featured: true,
    en: {
      title: 'Giftun Island snorkelling day', dur: '8 hours',
      blurb: 'Hotel pickup, two reef stops, lunch on board, back by 17:00. Gear and marine park fees included.',
      highlights: ['Two separate reefs', 'Lunch cooked on board', 'Marine park fee paid', 'Maximum 18 people'],
      includes: ['Hotel pickup and drop-off', 'Mask, snorkel and fins', 'Lunch and soft drinks', 'Marine park fees'],
      plan: [
        { d: '08:00', t: 'Pickup', b: 'From your Hurghada or Makadi hotel to the marina.' },
        { d: '10:30', t: 'First reef', b: 'Ninety minutes in the water with a guide in the group.' },
        { d: '17:00', t: 'Back at the hotel', b: 'Second stop and lunch before the return.' }
      ]
    },
    ar: {
      title: 'يوم غطس في جزيرة الجفتون', dur: '٨ ساعات',
      blurb: 'استقبال من الفندق، محطتان على الشعاب، غداء على المركب، والعودة قبل الخامسة. المعدات ورسوم المحمية مشمولة.',
      highlights: ['شعبتان منفصلتان', 'غداء يُطهى على المركب', 'رسوم المحمية مدفوعة', 'العدد الأقصى ١٨ شخصًا'],
      includes: ['انتقال من وإلى الفندق', 'قناع وأنبوب وزعانف', 'الغداء والمشروبات', 'رسوم المحمية البحرية'],
      plan: [
        { d: '٨:٠٠', t: 'الانطلاق', b: 'من فندقك في الغردقة أو مكادي إلى المارينا.' },
        { d: '١٠:٣٠', t: 'الشعبة الأولى', b: 'تسعون دقيقة في الماء مع مرشد داخل المجموعة.' },
        { d: '١٧:٠٠', t: 'العودة', b: 'محطة ثانية وغداء قبل الرجوع.' }
      ]
    }
  },
  {
    id: 'rasmohammed', type: 'day', cities: ['sharm'],
    price: 58, rating: '4.8', reviews: 233, tone: '#D8E4F5',
    en: {
      title: 'Ras Mohammed diving day', dur: '9 hours',
      blurb: 'Two dives inside the national park with a divemaster who works these sites every week.',
      highlights: ['Shark and Yolanda reef', 'Two guided dives', 'Certified divers only', 'Nitrox on request'],
      includes: ['Tanks, weights and guide', 'Park fees', 'Lunch on board', 'Hotel transfer'],
      plan: [
        { d: '07:30', t: 'Pickup', b: 'From Naama Bay or Nabq to the harbour.' },
        { d: '10:00', t: 'First dive', b: 'Shark reef wall, forty-five minutes.' },
        { d: '16:30', t: 'Back ashore', b: 'Second dive and lunch before the return.' }
      ]
    },
    ar: {
      title: 'يوم غوص في رأس محمد', dur: '٩ ساعات',
      blurb: 'غوصتان داخل المحمية مع مرشد غوص يعمل في هذه المواقع كل أسبوع.',
      highlights: ['شعاب شارك ويولاندا', 'غوصتان بمرافقة مرشد', 'للغواصين المرخصين فقط', 'نيتروكس عند الطلب'],
      includes: ['الاسطوانات والأوزان والمرشد', 'رسوم المحمية', 'غداء على المركب', 'انتقال من الفندق'],
      plan: [
        { d: '٧:٣٠', t: 'الانطلاق', b: 'من خليج نعمة أو نبق إلى الميناء.' },
        { d: '١٠:٠٠', t: 'الغوصة الأولى', b: 'جدار شعاب شارك، خمس وأربعون دقيقة.' },
        { d: '١٦:٣٠', t: 'العودة', b: 'الغوصة الثانية والغداء قبل الرجوع.' }
      ]
    }
  },
  {
    id: 'marsa', type: 'day', cities: ['marsa'],
    price: 48, rating: '4.9', reviews: 207, tone: '#E7DBF7',
    en: {
      title: 'Dolphin House reef day, Marsa Alam', dur: '8 hours',
      blurb: 'Samadai reef, where the spinner dolphins rest in the lagoon and boats keep their distance by law.',
      highlights: ['Samadai lagoon', 'Snorkel zone only, no chasing', 'Two reef stops', 'Small boat'],
      includes: ['Hotel pickup', 'Gear and guide', 'Lunch on board', 'Reserve fees'],
      plan: [
        { d: '07:00', t: 'Pickup', b: 'From Marsa Alam or Port Ghalib hotels.' },
        { d: '09:30', t: 'Samadai', b: 'Snorkelling in the permitted zone, dolphins on their own terms.' },
        { d: '16:00', t: 'Back at the hotel', b: 'Second reef and lunch on the way in.' }
      ]
    },
    ar: {
      title: 'يوم بيت الدلافين، مرسى علم', dur: '٨ ساعات',
      blurb: 'شعاب سماداي، حيث ترتاح الدلافين الدوّارة في البحيرة وتلتزم المراكب بمسافة يحددها القانون.',
      highlights: ['بحيرة سماداي', 'منطقة سنوركل فقط دون مطاردة', 'محطتان على الشعاب', 'مركب صغير'],
      includes: ['استقبال من الفندق', 'المعدات والمرشد', 'غداء على المركب', 'رسوم المحمية'],
      plan: [
        { d: '٧:٠٠', t: 'الانطلاق', b: 'من فنادق مرسى علم أو بورت غالب.' },
        { d: '٩:٣٠', t: 'سماداي', b: 'غطس في المنطقة المسموح بها، والدلافين تقترب وقتما تشاء.' },
        { d: '١٦:٠٠', t: 'العودة', b: 'شعبة ثانية وغداء في طريق الرجوع.' }
      ]
    }
  },
  {
    id: 'dahabday', type: 'day', cities: ['dahab'],
    price: 40, rating: '4.8', reviews: 154, tone: '#E4F79B',
    en: {
      title: 'Blue Hole and Abu Galum, Dahab', dur: '8 hours',
      blurb: 'Snorkel the rim of the Blue Hole, then camel along the coast to a Bedouin camp for lunch.',
      highlights: ['Blue Hole rim', 'Camel to Abu Galum', 'Lunch at the camp', 'Back before sunset'],
      includes: ['Transfer from Dahab or Sharm', 'Snorkel gear', 'Camel ride', 'Lunch'],
      plan: [
        { d: '08:30', t: 'Pickup', b: 'From your Dahab hotel, or 90 minutes earlier from Sharm.' },
        { d: '10:00', t: 'Blue Hole', b: 'Snorkelling the rim, which is the part worth seeing anyway.' },
        { d: '16:30', t: 'Return', b: 'Camel back along the coast after lunch at the camp.' }
      ]
    },
    ar: {
      title: 'البلو هول وأبو جالوم، دهب', dur: '٨ ساعات',
      blurb: 'غطس على حافة البلو هول، ثم رحلة بالجمال على الساحل إلى مخيم بدوي للغداء.',
      highlights: ['حافة البلو هول', 'جمال إلى أبو جالوم', 'غداء في المخيم', 'العودة قبل الغروب'],
      includes: ['انتقال من دهب أو شرم', 'معدات الغطس', 'ركوب الجمال', 'الغداء'],
      plan: [
        { d: '٨:٣٠', t: 'الانطلاق', b: 'من فندقك في دهب، أو قبلها بساعة ونصف من شرم.' },
        { d: '١٠:٠٠', t: 'البلو هول', b: 'غطس على الحافة، وهي الجزء الذي يستحق المشاهدة فعلًا.' },
        { d: '١٦:٣٠', t: 'العودة', b: 'العودة بالجمال على الساحل بعد الغداء في المخيم.' }
      ]
    }
  },
  {
    id: 'alexday', type: 'route', from: 'cairo', to: 'alex', cities: ['cairo', 'alex'],
    price: 75, rating: '4.7', reviews: 188, tone: '#F6DCCB',
    en: {
      title: 'Alexandria in a day, from Cairo', dur: '13 hours',
      blurb: 'Down the desert road at dawn, the catacombs, the library and a fish lunch on the corniche.',
      highlights: ['Kom el-Shoqafa catacombs', 'Qaitbay citadel', 'Bibliotheca Alexandrina', 'Seafood on the corniche'],
      includes: ['Private car and driver', 'Egyptologist guide', 'All entrance tickets', 'Cairo hotel pickup'],
      plan: [
        { d: '06:00', t: 'Leave Cairo', b: 'Desert road, arriving on the coast around 09:30.' },
        { d: '10:00', t: 'The city', b: 'Catacombs, Pompey\'s Pillar, the citadel and the library.' },
        { d: '19:00', t: 'Back in Cairo', b: 'Returning after lunch on the corniche.' }
      ]
    },
    ar: {
      title: 'الإسكندرية في يوم، من القاهرة', dur: '١٣ ساعة',
      blurb: 'الطريق الصحراوي عند الفجر، ثم الكتاكومب والمكتبة وغداء سمك على الكورنيش.',
      highlights: ['مقابر كوم الشقافة', 'قلعة قايتباي', 'مكتبة الإسكندرية', 'أسماك على الكورنيش'],
      includes: ['سيارة خاصة وسائق', 'مرشد آثار', 'كل تذاكر الدخول', 'استقبال من فندق القاهرة'],
      plan: [
        { d: '٦:٠٠', t: 'المغادرة من القاهرة', b: 'الطريق الصحراوي، والوصول إلى الساحل نحو ٩:٣٠.' },
        { d: '١٠:٠٠', t: 'المدينة', b: 'الكتاكومب وعمود السواري والقلعة والمكتبة.' },
        { d: '١٩:٠٠', t: 'العودة', b: 'الرجوع إلى القاهرة بعد الغداء على الكورنيش.' }
      ]
    }
  }
];


// ---- What the Admin has changed, applied for every page that loads this file ----
// The Admin keeps its edits in the shared demo database (tp-store.js): programme
// edits in `meta`, new programmes in `extra`, city names in `cityEdits`. Only
// published programmes reach the Website, Booking page and App.
const TPD = (typeof window !== 'undefined' && window.TPData) ? window.TPData : null;
// Recomputed whenever the data changes, so a page always reads the current copy.
function live(fn) { if (TPD) { TPD.onChange(fn); TPD.ready().then(fn, () => {}); } }
function dbNow() { return TPD ? TPD.db() : null; }

function linesOr(v, fallback) { return Array.isArray(v) ? v : fallback; }

export function mergeProgram(p, m) {
  m = m || {};
  const enBase = Object.assign({ blurb: '', highlights: [], includes: [], excludes: [], plan: [] }, p.en || {});
  const arBase = Object.assign({ blurb: '', highlights: [], includes: [], excludes: [], plan: [] }, p.ar || {});
  const en = Object.assign({}, enBase,
    m.titleEn ? { title: m.titleEn } : {}, m.dur ? { dur: m.dur } : {},
    m.blurbEn !== undefined ? { blurb: m.blurbEn } : {},
    { highlights: linesOr(m.highlightsEn, enBase.highlights), includes: linesOr(m.includesEn, enBase.includes), excludes: linesOr(m.excludesEn, enBase.excludes), plan: linesOr(m.planEn, enBase.plan) },
    m.seoTitleEn ? { seoTitle: m.seoTitleEn } : {}, m.seoDescEn ? { seoDesc: m.seoDescEn } : {});
  const ar = Object.assign({}, arBase,
    m.titleAr ? { title: m.titleAr } : {}, m.durAr ? { dur: m.durAr } : (!arBase.dur && m.dur ? { dur: m.dur } : {}),
    m.blurbAr !== undefined ? { blurb: m.blurbAr } : {},
    { highlights: linesOr(m.highlightsAr, arBase.highlights), includes: linesOr(m.includesAr, arBase.includes), excludes: linesOr(m.excludesAr, arBase.excludes), plan: linesOr(m.planAr, arBase.plan) },
    m.seoTitleAr ? { seoTitle: m.seoTitleAr } : {}, m.seoDescAr ? { seoDesc: m.seoDescAr } : {});
  if (!ar.title) ar.title = en.title;
  const cities = m.cities || p.cities || ['cairo'];
  const type = m.type || p.type;
  const RV = ((dbNow() || {}).reviews || []).filter((r) => r && r.program === p.id && !r.hidden && Number(r.rating) > 0);
  const bn = Number(p.reviews) || 0, br = parseFloat(p.rating) || 0;
  const rate = { n: (br ? bn : 0) + RV.length, sum: (br ? br * bn : 0) + RV.reduce((a, r) => a + Math.min(5, Number(r.rating)), 0) };
  return Object.assign({}, p, {
    price: m.price !== undefined ? m.price : p.price, type: type, cities: cities,
    from: p.from || (type === 'route' ? cities[0] : undefined), to: p.to || (type === 'route' ? cities[cities.length - 1] : undefined),
    featured: m.featured !== undefined ? m.featured : !!p.featured,
    // a programme scheduled to publish goes live by itself once its time has come
    status: m.status === 'draft' && m.publishAt && Date.now() >= m.publishAt ? 'published' : (m.status || p.status || 'published'),
    seats: m.seats || p.seats || 16, tone: m.tone || p.tone || '#E4E7EC',
    // the rating counts the reviews travellers leave (Admin → Reviews, those not hidden)
    // on top of a first programme's earlier ones; none at all reads as a new programme
    rating: rate.n ? (Math.round((rate.sum / rate.n) * 10) / 10).toFixed(1) : '—', reviews: rate.n, isNew: !rate.n, en: en, ar: ar,
    // departures, prices, policies and the rest the editor keeps (TPData.progx reads them)
    x: m.x || p.x || undefined
  });
}

// ---- The guide shown on a programme's page ----
// The one picked in the editor (Admin → Programmes → Details → Guide) from the Guides
// list, with the languages they speak; otherwise a licensed guide assigned before departure.
const LANG_NAMES = { EN: ['English', 'الإنجليزية'], AR: ['Arabic', 'العربية'], FR: ['French', 'الفرنسية'], DE: ['German', 'الألمانية'], IT: ['Italian', 'الإيطالية'],
  ES: ['Spanish', 'الإسبانية'], RU: ['Russian', 'الروسية'], JA: ['Japanese', 'اليابانية'], ZH: ['Chinese', 'الصينية'], PT: ['Portuguese', 'البرتغالية'] };
export function guideOf(p, lang) {
  const ar = lang === 'ar', id = p && p.x && p.x.info ? p.x.info.guide : '';
  const g = id ? (((dbNow() || {}).guides) || []).filter((q) => q && q.id === id)[0] : null;
  const name = (l) => (LANG_NAMES[String(l).toUpperCase()] || [l, l])[ar ? 1 : 0];
  const langs = g ? (g.langs || []) : ((p && p.x && p.x.info && p.x.info.langs) || []);
  const said = langs.map(name).join(ar ? ' و' : ', ');
  if (!g) return { has: false, name: ar ? 'مرشد مرخّص' : 'A licensed guide', initials: '', role: (ar ? 'يُحدَّد قبل السفر' : 'Assigned before departure') + (said ? ' · ' + said : '') };
  const ini = String(g.name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('');
  const trips = Number(g.trips) || 0;
  return { has: true, id: g.id, name: g.name, initials: ini, rating: g.rating || '',
    role: (ar ? 'مرشد مرخّص' : 'Licensed guide') + (said ? ' · ' + said : '') + (trips ? ' · ' + (ar ? String(trips).replace(/\d/g, (d) => AR_DIGITS.charAt(+d)) + ' رحلة' : trips + ' trips') : '') };
}

// ---- A programme's stops: where, when and for how long ----
// The Website's "stop by stop" timeline and the App's trip map both read this. The
// editor's own day details come first (Admin → Programmes → Day by day → More
// details), then the notes built in for the first programmes (tour-stops.js), then
// the programme's route and its cities. Empty means "leave it out", never a filler.
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function arDigits(v) { return String(v).replace(/\d/g, (d) => AR_DIGITS.charAt(+d)).replace(/\./g, '٫'); }
export function lenLabel(n, unit, lang) {
  n = Number(n);
  if (!(n > 0)) return '';
  const h = unit === 'h';
  if (lang === 'ar') {
    if (n === 1) return h ? 'ساعة' : 'يوم';
    if (n === 2) return h ? 'ساعتان' : 'يومان';
    if (n >= 3 && n <= 10 && n % 1 === 0) return arDigits(n) + (h ? ' ساعات' : ' أيام');
    return arDigits(n) + (h ? ' ساعة' : ' يومًا');
  }
  if (n === 1) return h ? '1 hr' : '1 day';
  return n + (h ? ' hrs' : ' days');
}
export function dayInfo(p, lang, builtIn) {
  const own = p && p[lang] && p[lang].plan && p[lang].plan.length ? p[lang].plan : ((p && p.en && p.en.plan) || []);
  const en = (p && p.en && p.en.plan) || [], B = builtIn || [], n = own.length;
  const cities = p && p.cities && p.cities.length ? p.cities : ['cairo'];
  const DB = dbNow(), rt = DB && DB.routes && p ? DB.routes[p.id] : null;
  const rs = rt && Array.isArray(rt.stops) && rt.stops.length === n ? rt.stops : null;
  return own.map((x, i) => {
    const e = en[i] || {}, b = B[i] || {};
    const pick = (k) => (x[k] !== undefined && x[k] !== null && x[k] !== '' ? x[k] : (e[k] !== undefined && e[k] !== null ? e[k] : ''));
    const t = String(pick('time') || '').trim();
    const time = t ? (lang === 'ar' ? arDigits(t) : t) : (b.time && b.time !== '—' ? b.time : '');
    let dur = pick('len') ? lenLabel(pick('len'), pick('unit') || 'd', lang) : (b.dur || '');
    if (!dur && rs) dur = lenLabel(Number(rs[i].days) || 0, 'd', lang);
    const set = String(pick('place') || '');
    const place = set || (rs && rs[i].city) || cities[Math.min(cities.length - 1, Math.floor(i * cities.length / Math.max(1, n)))];
    const note = String(x.note || '').trim() || b.note || '';
    const acts = (Array.isArray(x.acts) ? x.acts : []).map((a) => String(a || '').trim()).filter(Boolean);
    return { time: time, dur: dur, note: note, place: place, placeSet: !!set, acts: acts };
  });
}

function effectivePrograms() {
  const DB = dbNow();
  if (!DB) return BASE_PROGRAMS;
  const meta = DB.meta || {};
  const all = BASE_PROGRAMS.map((p) => mergeProgram(p, meta[p.id])).concat((DB.extra || []).map((p) => mergeProgram(p, meta[p.id])));
  const live = all.filter((p) => p.status === 'published');
  return live.length ? live : all.slice(0, 1);
}

function effectiveCities() {
  const DB = dbNow();
  if (!DB || !DB.cityEdits) return BASE_CITIES;
  return BASE_CITIES.map((c) => Object.assign({}, c, DB.cityEdits[c.id] || {})).filter((c) => !c.hidden);
}

export let PROGRAMS = effectivePrograms();
export let CITIES = effectiveCities();
live(() => { PROGRAMS = effectivePrograms(); CITIES = effectiveCities(); });
