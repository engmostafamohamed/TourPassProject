// Per-stop timing and the "character" line for each place, aligned by index to
// each programme's `plan` array in tour-data.js.
export const STOPS = {
  eg11: {
    en: [
      { time: '07:40', dur: '2 days', note: 'Giza is loud, hot and completely unbothered by you — which is exactly why arriving at opening, before the coach parties, changes the whole thing.' },
      { time: '09:15', dur: '1 day', note: 'Karnak is not a temple so much as a city of them, built over two thousand years. The Hypostyle Hall at five in the afternoon turns orange and empties out.' },
      { time: '06:00', dur: '3 days', note: 'The stretch between Luxor and Aswan is the only part of Egypt still best seen from the water. Villages, sugar cane, and no road noise.' },
      { time: '04:00', dur: '1 day', note: 'Ramesses had four copies of himself carved eighteen metres high facing the sunrise, then the whole mountain was cut up and moved in the sixties. Both facts are visible at once.' },
      { time: '11:00', dur: '3 days', note: 'Hurghada is the decompression. Reef in the morning, nothing scheduled after that, and the Red Sea is twenty-six degrees most of the year.' },
      { time: '—', dur: '3 hrs', note: 'A quiet handover at the airport. Your guide waits until you are through security.' }
    ],
    ar: [
      { time: '٧:٤٠', dur: 'يومان', note: 'الجيزة صاخبة وحارة ولا تعبأ بك إطلاقًا — ولهذا فإن الوصول عند الفتح، قبل حافلات المجموعات، يغيّر التجربة كلها.' },
      { time: '٩:١٥', dur: 'يوم', note: 'الكرنك ليس معبدًا بل مدينة من المعابد بُنيت على مدى ألفي عام. وقاعة الأعمدة في الخامسة عصرًا تتحول إلى برتقالي وتخلو من الزحام.' },
      { time: '٦:٠٠', dur: '٣ أيام', note: 'المسافة بين الأقصر وأسوان هي الجزء الوحيد من مصر الذي ما زال يُرى من الماء أفضل. قرى وقصب سكر وبلا ضجيج طرق.' },
      { time: '٤:٠٠', dur: 'يوم', note: 'نحت رمسيس أربع نسخ من نفسه بارتفاع ثمانية عشر مترًا تواجه الشروق، ثم قُطع الجبل كله ونُقل في الستينيات. والحقيقتان مرئيتان معًا.' },
      { time: '١١:٠٠', dur: '٣ أيام', note: 'الغردقة هي فترة الاسترخاء. شعاب صباحًا، ولا شيء مجدول بعدها، والبحر الأحمر عند ست وعشرين درجة معظم العام.' },
      { time: '—', dur: '٣ ساعات', note: 'توديع هادئ في المطار. مرشدك ينتظر حتى تعبر بوابة الأمن.' }
    ]
  },
  luxaswan5: {
    en: [
      { time: '16:00', dur: '2 hrs', note: 'Entering Karnak an hour before closing means the Hypostyle Hall to yourselves, with the light coming in sideways through the clerestory.' },
      { time: '06:30', dur: '5 hrs', note: 'The west bank was where the dead lived. Three tombs are included and your guide will tell you which three are open and worth it that week.' },
      { time: '08:00', dur: '6 hrs', note: 'Edfu is the best-preserved temple in Egypt and the quietest stop of the day if you arrive before eleven. Kom Ombo sits right on the river bend.' },
      { time: '04:00', dur: '9 hrs', note: 'Abu Simbel first, then Philae — a temple on an island that was also moved, stone by stone, when the dam went in.' },
      { time: '—', dur: '1 hr', note: 'Transfer with enough margin that a delayed convoy never becomes a missed flight.' }
    ],
    ar: [
      { time: '١٦:٠٠', dur: 'ساعتان', note: 'دخول الكرنك قبل الإغلاق بساعة يعني قاعة الأعمدة لكم وحدكم، والضوء يدخل جانبيًا من النوافذ العلوية.' },
      { time: '٦:٣٠', dur: '٥ ساعات', note: 'البر الغربي هو حيث سكن الموتى. ثلاث مقابر مشمولة، ومرشدك سيخبرك أيها مفتوح ويستحق تلك الأسبوع.' },
      { time: '٨:٠٠', dur: '٦ ساعات', note: 'إدفو أفضل معبد محفوظ في مصر وأهدأ محطة في اليوم إن وصلت قبل الحادية عشرة. وكوم أمبو يقف على منعطف النهر مباشرة.' },
      { time: '٤:٠٠', dur: '٩ ساعات', note: 'أبو سمبل أولًا ثم فيلة — معبد على جزيرة نُقل هو الآخر حجرًا حجرًا عند بناء السد.' },
      { time: '—', dur: 'ساعة', note: 'انتقال بهامش وقت يكفي حتى لا تتحول قافلة متأخرة إلى رحلة فائتة.' }
    ]
  },
  cruise: {
    en: [
      { time: '12:00', dur: '6 hrs', note: 'Embarkation is the easy part. Luxor Temple after dark is lit from below and takes forty minutes.' },
      { time: '06:30', dur: '1 day', note: 'Tombs in the cool of the morning, then the engine starts and the bank begins moving past the sun deck.' },
      { time: '08:00', dur: '1 day', note: 'Both temples are a short walk from where the boat ties up. No coach, no transfer, no waiting in a car park.' },
      { time: '09:00', dur: '1 day', note: 'Aswan is where the Nile stops being agricultural and starts being granite. Philae, the dam, and the obelisk still lying in its quarry.' },
      { time: '08:00', dur: '1 hr', note: 'Breakfast on board while the boat is still tied up, which is the calmest half hour of the trip.' }
    ],
    ar: [
      { time: '١٢:٠٠', dur: '٦ ساعات', note: 'الصعود هو الجزء السهل. ومعبد الأقصر بعد المغرب مُضاء من أسفل ويستغرق أربعين دقيقة.' },
      { time: '٦:٣٠', dur: 'يوم', note: 'المقابر في برودة الصباح، ثم يبدأ المحرك ويبدأ الشاطئ في المرور أمام السطح الشمسي.' },
      { time: '٨:٠٠', dur: 'يوم', note: 'المعبدان على مسافة قصيرة من مرسى الباخرة. بلا حافلة ولا انتقال ولا انتظار في موقف.' },
      { time: '٩:٠٠', dur: 'يوم', note: 'أسوان حيث يتوقف النيل عن كونه زراعيًا ويصير جرانيتًا. فيلة والسد والمسلة ما زالت راقدة في محجرها.' },
      { time: '٨:٠٠', dur: 'ساعة', note: 'إفطار على الباخرة وهي ما زالت راسية، وهو أهدأ نصف ساعة في الرحلة.' }
    ]
  },
  cairo4: {
    en: [
      { time: '—', dur: '3 hrs', note: 'Khan el-Khalili after dark is a working market first and a tourist stop second. Coffee at El Fishawy has been served continuously since 1797.' },
      { time: '08:00', dur: '5 hrs', note: 'Khufu is the only one of the seven wonders still standing, and it was already two thousand years old when Cleopatra was born.' },
      { time: '09:00', dur: '6 hrs', note: 'The Grand Egyptian Museum holds the complete Tutankhamun collection for the first time. Saqqara after lunch is where pyramid-building was invented and got it wrong twice first.' },
      { time: '09:30', dur: '3 hrs', note: 'Coptic Cairo is six streets of churches and a synagogue stacked on Roman foundations, and it is quiet in a way the rest of the city never is.' }
    ],
    ar: [
      { time: '—', dur: '٣ ساعات', note: 'خان الخليلي بعد المغرب سوق عامل أولًا ومزار سياحي ثانيًا. والقهوة في الفيشاوي تُقدَّم بلا انقطاع منذ ١٧٩٧.' },
      { time: '٨:٠٠', dur: '٥ ساعات', note: 'خوفو هو الوحيد الباقي من عجائب الدنيا السبع، وكان عمره ألفي عام حين وُلدت كليوباترا.' },
      { time: '٩:٠٠', dur: '٦ ساعات', note: 'المتحف المصري الكبير يضم مجموعة توت عنخ آمون كاملة لأول مرة. وسقارة بعد الغداء حيث اختُرع بناء الأهرامات بعد محاولتين فاشلتين.' },
      { time: '٩:٣٠', dur: '٣ ساعات', note: 'مصر القديمة ستة شوارع من الكنائس ومعبد يهودي فوق أساسات رومانية، وهي هادئة على نحو لا تعرفه بقية المدينة.' }
    ]
  },
  whitedesert: {
    en: [
      { time: '06:00', dur: '8 hrs', note: 'The Black Desert is volcanic gravel over orange sand and looks like a photographic negative of everything around it.' },
      { time: '18:30', dur: 'overnight', note: 'The chalk formations were carved by wind out of an ancient seabed. At night with no generator running you can hear the sand move.' },
      { time: '05:40', dur: '8 hrs', note: 'First light hits the formations from the side and they go from white to pink for about twenty minutes.' }
    ],
    ar: [
      { time: '٦:٠٠', dur: '٨ ساعات', note: 'الصحراء السوداء حصى بركاني فوق رمل برتقالي، وتبدو كالنيغاتيف الفوتوغرافي لكل ما حولها.' },
      { time: '١٨:٣٠', dur: 'مبيت', note: 'نحتت الرياح التكوينات الطباشيرية من قاع بحر قديم. وفي الليل بلا مولد يعمل يمكنك سماع الرمل يتحرك.' },
      { time: '٥:٤٠', dur: '٨ ساعات', note: 'أول ضوء يضرب التكوينات من الجانب فتتحول من الأبيض إلى الوردي نحو عشرين دقيقة.' }
    ]
  },
  siwa3: {
    en: [
      { time: '16:00', dur: '4 hrs', note: 'Shali was built entirely from salt-mud brick and partly dissolved in a three-day rainstorm in 1926. What is left is still standing and still lived around.' },
      { time: '08:00', dur: '1 day', note: 'The Great Sand Sea starts where the palms stop, abruptly. There are marine fossils on the ground here, which takes a second to accept.' },
      { time: '09:00', dur: '4 hrs', note: 'Cleopatra spring is a stone pool of clear water that never stops moving, and the salt lakes nearby are the colour of swimming pools by accident.' }
    ],
    ar: [
      { time: '١٦:٠٠', dur: '٤ ساعات', note: 'بُنيت شالي بالكامل من طوب الطين المالح وذابت جزئيًا في مطر استمر ثلاثة أيام عام ١٩٢٦. وما بقي منها ما زال قائمًا ومسكونًا حوله.' },
      { time: '٨:٠٠', dur: 'يوم', note: 'بحر الرمال الأعظم يبدأ حيث ينتهي النخيل، فجأة. وهناك حفريات بحرية على الأرض هنا، ويحتاج الأمر لحظة لتصديقه.' },
      { time: '٩:٠٠', dur: '٤ ساعات', note: 'عين كليوباترا بركة حجرية بماء صافٍ لا يتوقف عن الحركة، وبحيرات الملح القريبة بلون حمامات السباحة بالمصادفة.' }
    ]
  },
  abusimbel: {
    en: [
      { time: '03:30', dur: '30 min', note: 'An unreasonable hour, but the convoy system means everyone leaves together and the road south is empty.' },
      { time: '07:00', dur: '2 hrs', note: 'The facade faces east so it is lit from the front at exactly the hour you arrive. Inside, the sanctuary was aligned so sunlight reaches the back wall twice a year.' },
      { time: '13:00', dur: '20 min', note: 'Back at the hotel by early afternoon with the rest of the day and a very good reason to nap.' }
    ],
    ar: [
      { time: '٣:٣٠', dur: '٣٠ دقيقة', note: 'ساعة غير معقولة، لكن نظام القوافل يعني أن الجميع ينطلق معًا والطريق جنوبًا خالٍ.' },
      { time: '٧:٠٠', dur: 'ساعتان', note: 'الواجهة تتجه شرقًا فتكون مضاءة من الأمام في الساعة نفسها التي تصل فيها. وفي الداخل، صُمم قدس الأقداس ليصل الضوء إلى جداره الخلفي مرتين في السنة.' },
      { time: '١٣:٠٠', dur: '٢٠ دقيقة', note: 'العودة إلى الفندق بعد الظهر مبكرًا، وأمامك بقية اليوم وسبب وجيه جدًا للنوم.' }
    ]
  },
  giftun: {
    en: [
      { time: '08:00', dur: '1 hr', note: 'The marina run is short. The boat is a wooden day boat with shade, not a party catamaran.' },
      { time: '10:30', dur: '90 min', note: 'The first reef drops from waist-deep to about twelve metres within a few fin kicks, which is why it works for people who have never snorkelled.' },
      { time: '17:00', dur: '1 hr', note: 'Second stop after lunch, then a slow run back with the wind behind you.' }
    ],
    ar: [
      { time: '٨:٠٠', dur: 'ساعة', note: 'الطريق إلى المارينا قصير. والمركب خشبي نهاري بمظلات، لا كاتاماران حفلات.' },
      { time: '١٠:٣٠', dur: '٩٠ دقيقة', note: 'الشعبة الأولى تهبط من عمق الخصر إلى نحو اثني عشر مترًا خلال ضربات زعانف قليلة، ولهذا تناسب من لم يغطس من قبل.' },
      { time: '١٧:٠٠', dur: 'ساعة', note: 'محطة ثانية بعد الغداء، ثم عودة هادئة والريح من خلفك.' }
    ]
  },
  rasmohammed: {
    en: [
      { time: '07:30', dur: '1 hr', note: 'Ras Mohammed is a national park at the tip of Sinai where two seas meet, which is why the fish density is what it is.' },
      { time: '10:00', dur: '45 min', note: 'Shark reef is a vertical wall. You drift it rather than swim it, and the schooling barracuda are usually at about eighteen metres.' },
      { time: '16:30', dur: '45 min', note: 'Yolanda reef has a cargo of bathroom fittings scattered across the sand from a 1980 wreck, which is genuinely how it is.' }
    ],
    ar: [
      { time: '٧:٣٠', dur: 'ساعة', note: 'رأس محمد محمية طبيعية عند طرف سيناء يلتقي فيها بحران، ولهذا كثافة الأسماك على ما هي عليه.' },
      { time: '١٠:٠٠', dur: '٤٥ دقيقة', note: 'شعبة شارك جدار رأسي. تنجرف معه لا تسبح فيه، وأسراب الباراكودا عادة على عمق ثمانية عشر مترًا.' },
      { time: '١٦:٣٠', dur: '٤٥ دقيقة', note: 'شعبة يولاندا تحمل شحنة أدوات صحية متناثرة على الرمل من حطام سفينة عام ١٩٨٠، وهذا بالضبط ما هو عليه الأمر.' }
    ]
  },
  marsa: {
    en: [
      { time: '07:00', dur: '90 min', note: 'Samadai is a horseshoe reef with a lagoon inside it. The dolphins sleep there in daylight, which is why the rules exist.' },
      { time: '09:30', dur: '2 hrs', note: 'Boats stay outside the core zone by law and you snorkel the permitted band. Nobody chases anything, and they come closer for it.' },
      { time: '16:00', dur: '90 min', note: 'A second reef on the way in, usually with turtles on the seagrass.' }
    ],
    ar: [
      { time: '٧:٠٠', dur: '٩٠ دقيقة', note: 'سماداي شعبة على شكل حدوة حصان بداخلها بحيرة. والدلافين تنام فيها نهارًا، ولهذا وُضعت القواعد.' },
      { time: '٩:٣٠', dur: 'ساعتان', note: 'المراكب تبقى خارج المنطقة الأساسية بحكم القانون وتغطس في النطاق المسموح. لا أحد يطارد شيئًا، ولهذا تقترب أكثر.' },
      { time: '١٦:٠٠', dur: '٩٠ دقيقة', note: 'شعبة ثانية في طريق العودة، وعادة بها سلاحف على أعشاب البحر.' }
    ]
  },
  dahabday: {
    en: [
      { time: '08:30', dur: '1 hr', note: 'Dahab is the one place on the Sinai coast that never became a resort strip, and it shows in the first five minutes.' },
      { time: '10:00', dur: '2 hrs', note: 'The Blue Hole has a reputation it earned from technical divers. The rim is shallow, safe and the best coral of the day.' },
      { time: '16:30', dur: '3 hrs', note: 'Abu Galum is reachable only by camel or boat, which is the entire reason the beach is empty when you get there.' }
    ],
    ar: [
      { time: '٨:٣٠', dur: 'ساعة', note: 'دهب المكان الوحيد على ساحل سيناء الذي لم يتحول إلى شريط منتجعات، ويظهر ذلك في أول خمس دقائق.' },
      { time: '١٠:٠٠', dur: 'ساعتان', note: 'للبلو هول سمعة اكتسبها من الغواصين التقنيين. أما الحافة فضحلة وآمنة وفيها أجمل مرجان في اليوم.' },
      { time: '١٦:٣٠', dur: '٣ ساعات', note: 'أبو جالوم لا يُوصل إليه إلا بالجمال أو بالقارب، وهذا هو السبب الكامل في أن الشاطئ خالٍ حين تصل.' }
    ]
  },
  alexday: {
    en: [
      { time: '06:00', dur: '3.5 hrs', note: 'The desert road is fast and dull, which is the point — you arrive with the whole day still ahead of you.' },
      { time: '10:00', dur: '6 hrs', note: 'Kom el-Shoqafa is a Roman tomb complex cut three levels into rock, with Egyptian gods carved in Roman dress. Nowhere else looks like it.' },
      { time: '19:00', dur: '3.5 hrs', note: 'Lunch is on the corniche and the fish is chosen from ice at the front, not from a menu.' }
    ],
    ar: [
      { time: '٦:٠٠', dur: '٣٫٥ ساعة', note: 'الطريق الصحراوي سريع وممل، وهذا هو المقصود — تصل واليوم كله ما زال أمامك.' },
      { time: '١٠:٠٠', dur: '٦ ساعات', note: 'كوم الشقافة مجمع مقابر روماني محفور ثلاثة مستويات في الصخر، بآلهة مصرية منحوتة بزي روماني. ولا يوجد مكان آخر يشبهه.' },
      { time: '١٩:٠٠', dur: '٣٫٥ ساعة', note: 'الغداء على الكورنيش، والسمك يُختار من الثلج في الواجهة لا من قائمة طعام.' }
    ]
  }
};

export const GUIDE = {
  en: { name: 'Mahmoud Hassan', role: 'Licensed guide · English, German, Arabic', chat: 'Chat', label: 'Your guide' },
  ar: { name: 'محمود حسن', role: 'مرشد مرخّص · إنجليزي وألماني وعربي', chat: 'محادثة', label: 'مرشدك' }
};

export const TIMELINE = {
  en: { title: 'The route, stop by stop', legendDone: 'Earlier that day', legendNow: 'Selected stop', legendNext: 'Still to come', tapHint: 'Tap any stop to read what makes it worth the time.' },
  ar: { title: 'المسار، محطة بمحطة', legendDone: 'قبلها في اليوم', legendNow: 'المحطة المختارة', legendNext: 'ما زال قادمًا', tapHint: 'اضغط أي محطة لتقرأ ما يجعلها تستحق الوقت.' }
};
