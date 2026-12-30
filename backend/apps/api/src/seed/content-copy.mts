/**
 * The website's content pages, word for word out of `design/tour-strings.js`.
 *
 * **Generated once and then owned here**, the way `photos.mts` owns the prototype's photo maps:
 * `tour-strings.js` is a browser module and cannot be imported, and the admin will edit these
 * rows rather than the file. `content-copy.spec.mts` reads the prototype as text and fails when
 * one of these strings is no longer in it — two copies of one rule is one copy and one bug, and
 * this is how the repository has kept the photo maps and the schedule defaults honest.
 *
 * Each entry is [our key, the English, the Arabic], and the comment above it is the prototype key
 * it came from. `careers.kicker`, `faq.kicker` and `contact.kicker` come from the nav labels,
 * because the prototype gives those three pages no kicker of their own and the menu word is what
 * it already shows above them.
 *
 * The ten pages are `CONTENT_PAGES`. The four legal ones have **no copy here at all**: the
 * prototype publishes none, and a privacy policy is not a thing to write from a design file
 * (`UC-W06` criterion 3).
 */
export const CONTENT_COPY: readonly (readonly [key: string, en: string, ar: string])[] = [
  // aboutKicker
  ['about.kicker', 'About us', 'من نحن'],
  // aboutTitle
  ['about.title', 'Built by the people who run the trips.', 'أسّسها من ينفذون الرحلات بأنفسهم.'],
  // aboutBody
  [
    'about.body',
    "We are not a booking platform reselling someone else's tours. We contract the boats, we employ the guides, and we answer the phone when something goes wrong at 22:00.",
    'لسنا منصة حجز تعيد بيع رحلات غيرها. نتعاقد على المراكب، ونوظّف المرشدين، ونرد على الهاتف حين يحدث خطأ في العاشرة مساءً.',
  ],
  // storyTitle
  ['about.storyTitle', 'Started with one minibus in Hurghada.', 'بدأنا بميكروباص واحد في الغردقة.'],
  // storyP1
  [
    'about.storyP1',
    'The company began in 2019 with a single vehicle and two guides running reef days out of Hurghada. Travellers kept asking whether we could also handle Luxor, then Aswan, then the whole eleven days.',
    'بدأت الشركة عام ٢٠١٩ بسيارة واحدة ومرشدَين ينفذان رحلات الشعاب من الغردقة. ظل المسافرون يسألون إن كنا نغطي الأقصر، ثم أسوان، ثم الأحد عشر يومًا كاملة.',
  ],
  // storyP2
  [
    'about.storyP2',
    'Today we operate in ten cities with our own guides and our own vehicles in both corridors. We still publish the name of every hotel, and we still answer the phone ourselves.',
    'اليوم نعمل في عشر مدن بمرشدينا وسياراتنا في الممرّين. وما زلنا ننشر اسم كل فندق، وما زلنا نرد على الهاتف بأنفسنا.',
  ],
  // guidesKicker
  ['guides.kicker', 'The team', 'الفريق'],
  // guidesTitle
  ['guides.title', 'Egyptologists, divers and drivers.', 'علماء آثار وغواصون وسائقون.'],
  // navCareers
  ['careers.kicker', 'Careers', 'الوظائف'],
  // careersTitle
  ['careers.title', 'Come and run trips with us.', 'انضم إلينا لتنفيذ الرحلات.'],
  // careersBody
  [
    'careers.body',
    'We hire guides, drivers and reservations staff across Cairo, Luxor, Aswan and the Red Sea coast.',
    'نوظّف مرشدين وسائقين وموظفي حجوزات في القاهرة والأقصر وأسوان وساحل البحر الأحمر.',
  ],
  // blogKicker
  ['journal.kicker', 'Journal', 'المدونة'],
  // blogTitle
  ['journal.title', 'Practical notes before you travel.', 'ملاحظات عملية قبل السفر.'],
  // navFaq
  ['faq.kicker', 'FAQ', 'الأسئلة الشائعة'],
  // faqTitle
  ['faq.title', 'Questions we get every day.', 'أسئلة تصلنا كل يوم.'],
  // navContact
  ['contact.kicker', 'Contact', 'اتصل بنا'],
  // contactTitle
  ['contact.title', 'Ask us anything before you pay.', 'اسألنا أي شيء قبل أن تدفع.'],
  // contactBody
  [
    'contact.body',
    'A real person on the reservations team, usually within fifteen minutes during Egyptian business hours.',
    'شخص حقيقي من فريق الحجوزات، عادة خلال خمس عشرة دقيقة في ساعات العمل بمصر.',
  ],
  // values[0].title
  ['about.value1.title', 'Specific, not vague', 'محدد لا مبهم'],
  // values[0].body
  [
    'about.value1.body',
    'The hotel has a name, the reef has a name, the guide has a name.',
    'الفندق له اسم، والشعبة لها اسم، والمرشد له اسم.',
  ],
  // values[1].title
  ['about.value2.title', 'Price before contact', 'السعر قبل التواصل'],
  // values[1].body
  [
    'about.value2.body',
    'No enquiry forms and no "contact us for a quote" anywhere on the site.',
    'لا نماذج استفسار ولا «تواصل معنا للسعر» في أي مكان.',
  ],
  // values[2].title
  ['about.value3.title', 'We answer at 22:00', 'نرد في العاشرة مساءً'],
  // values[2].body
  [
    'about.value3.body',
    'The reservations line is staffed by the people who run the operation.',
    'خط الحجوزات يديره من يشغّلون العمليات بأنفسهم.',
  ],
  // guides[0].name
  ['guides.member1.name', 'Ewell Torphy', 'إيويل تورفي'],
  // guides[0].role
  ['guides.member1.role', 'Founder, Hurghada', 'المؤسس، الغردقة'],
  // guides[1].name
  ['guides.member2.name', 'Marla Denning', 'مارلا دينينغ'],
  // guides[1].role
  ['guides.member2.role', 'Reservations lead', 'مديرة الحجوزات'],
  // guides[2].name
  ['guides.member3.name', 'Idris Kamau', 'إدريس كاماو'],
  // guides[2].role
  ['guides.member3.role', 'Egyptologist, Luxor', 'عالم آثار، الأقصر'],
  // guides[3].name
  ['guides.member4.name', 'Petra Lindqvist', 'بيترا ليندكفيست'],
  // guides[3].role
  ['guides.member4.role', 'Egyptologist, Aswan', 'عالمة آثار، أسوان'],
  // guides[4].name
  ['guides.member5.name', 'Sam Oyelaran', 'سام أويلاران'],
  // guides[4].role
  ['guides.member5.role', 'Divemaster, Sharm', 'مرشد غوص، شرم'],
  // guides[5].name
  ['guides.member6.name', 'Nadia Brandt', 'نادية براندت'],
  // guides[5].role
  ['guides.member6.role', 'Desert guide, Bahariya', 'مرشدة صحراء، الباويطي'],
  // guides[6].name
  ['guides.member7.name', 'Joel Ferreira', 'جويل فيريرا'],
  // guides[6].role
  ['guides.member7.role', 'Operations, Cairo', 'العمليات، القاهرة'],
  // guides[7].name
  ['guides.member8.name', 'Hana Sato', 'هانا ساتو'],
  // guides[7].role
  ['guides.member8.role', 'Guest relations', 'علاقات الضيوف'],
  // perks[0].title
  ['careers.perk1.title', 'Year-round contracts', 'عقود على مدار السنة'],
  // perks[0].body
  [
    'careers.perk1.body',
    'Guides are employed, not booked per trip.',
    'المرشدون موظفون لا متعاقدون لكل رحلة.',
  ],
  // perks[1].title
  ['careers.perk2.title', 'Paid certification', 'شهادات مدفوعة'],
  // perks[1].body
  [
    'careers.perk2.body',
    'Dive and guiding licences renewed at our cost.',
    'تجديد رخص الغوص والإرشاد على حسابنا.',
  ],
  // perks[2].title
  ['careers.perk3.title', 'Own the route', 'المسار ملكك'],
  // perks[2].body
  [
    'careers.perk3.body',
    'Guides shape the programmes they run.',
    'المرشدون يشاركون في تصميم البرامج التي ينفذونها.',
  ],
  // perks[3].title
  ['careers.perk4.title', 'Profit share', 'مشاركة في الأرباح'],
  // perks[3].body
  [
    'careers.perk4.body',
    'Everyone on the same scheme from day one.',
    'الجميع على النظام نفسه من اليوم الأول.',
  ],
  // faqs[0].q
  ['faq.item1.q', 'Why do you verify my phone number?', 'لماذا تتحققون من رقم هاتفي؟'],
  // faqs[0].a
  [
    'faq.item1.a',
    'Your driver calls that number on the morning of the trip. An unverified number is the single most common reason a pickup fails, so we confirm it before a booking is accepted.',
    'السائق يتصل بهذا الرقم صباح الرحلة. الرقم غير المتحقق منه هو السبب الأول لفشل الاستقبال، لذلك نؤكده قبل قبول الحجز.',
  ],
  // faqs[1].q
  ['faq.item2.q', 'Do I have to pay the whole amount now?', 'هل أدفع المبلغ كاملًا الآن؟'],
  // faqs[1].a
  [
    'faq.item2.a',
    'No. Twenty per cent confirms the seats and the balance is due 48 hours before you travel. The deposit figure is shown in your currency before you pay.',
    'لا. عشرون بالمئة تؤكد المقاعد، والباقي قبل السفر بثمانٍ وأربعين ساعة. تظهر قيمة الدفعة بعملتك قبل الدفع.',
  ],
  // faqs[2].q
  ['faq.item3.q', 'What does free cancellation cover?', 'ما الذي يغطيه الإلغاء المجاني؟'],
  // faqs[2].a
  [
    'faq.item3.a',
    'Cancel in writing up to 24 hours before departure and the deposit is returned in full. Inside 24 hours we can usually move you to another date instead.',
    'الإلغاء كتابةً حتى ٢٤ ساعة قبل الانطلاق يعيد الدفعة كاملة. وخلال ٢٤ ساعة يمكننا عادة نقلك إلى تاريخ آخر.',
  ],
  // faqs[3].q
  ['faq.item4.q', 'Are the prices per person?', 'هل الأسعار للفرد؟'],
  // faqs[3].a
  [
    'faq.item4.a',
    'Yes, and they include every entrance ticket, permit and marine park fee listed on the programme page. Nothing is added at the site.',
    'نعم، وتشمل كل تذاكر الدخول والتصاريح ورسوم المحميات المذكورة في صفحة البرنامج. لا يُضاف شيء في الموقع.',
  ],
  // faqs[4].q
  ['faq.item5.q', 'What if the weather cancels a boat day?', 'ماذا لو ألغى الطقس يوم المركب؟'],
  // faqs[4].a
  [
    'faq.item5.a',
    'The coastguard closes the port, not us. You are offered another date or a full refund of that day, including the deposit portion.',
    'خفر السواحل هو من يغلق الميناء لا نحن. يُعرض عليك تاريخ آخر أو استرداد كامل لذلك اليوم بما فيه الدفعة.',
  ],
  // faqs[5].q
  ['faq.item6.q', 'Which languages do your guides speak?', 'ما اللغات التي يتحدثها المرشدون؟'],
  // faqs[5].a
  [
    'faq.item6.a',
    'Arabic and English on every programme. German, Italian and Russian are available in Luxor, Aswan and Hurghada with notice.',
    'العربية والإنجليزية في كل البرامج. والألمانية والإيطالية والروسية متاحة في الأقصر وأسوان والغردقة بإشعار مسبق.',
  ],
  // postTitles[0]
  ['journal.post1', 'When to visit Egypt, month by month.', 'متى تزور مصر، شهرًا بشهر.'],
  // postTitles[1]
  ['journal.post2', 'What a 20% deposit actually covers.', 'ما الذي تغطيه دفعة الـ ٢٠٪ فعلًا.'],
  // postTitles[2]
  ['journal.post3', 'Luxor west bank: which three tombs.', 'البر الغربي بالأقصر: أي ثلاث مقابر.'],
  // postTitles[3]
  ['journal.post4', 'Red Sea reefs ranked by visibility.', 'شعاب البحر الأحمر مرتبة حسب وضوح الرؤية.'],
  // postTitles[4]
  ['journal.post5', 'Travelling with children in the Nile Valley.', 'السفر مع الأطفال في وادي النيل.'],
  // postTitles[5]
  ['journal.post6', 'Ramadan and the tourism calendar.', 'رمضان والتقويم السياحي.'],
];
