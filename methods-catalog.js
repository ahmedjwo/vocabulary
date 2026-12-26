(function () {
  "use strict";

  var SKILLS = [
    { id: "reading", ar: "القراءة", en: "Reading" },
    { id: "listening", ar: "الاستماع", en: "Listening" },
    { id: "writing", ar: "الكتابة", en: "Writing" },
    { id: "speaking", ar: "التحدث", en: "Speaking" }
  ];

  var METHODS = [
    /* Reading (10) */
    {
      id: "r1", skill: "reading",
      nameAr: "اختيار من متعدد (إنجليزي ← عربي)", nameEn: "Multiple Choice (EN to AR)",
      whyAr: "تثبّت الربط السريع بين شكل الكلمة الإنجليزية ومعناها العربي.",
      whyEn: "Builds fast recognition from English word to Arabic meaning.",
      howAr: "تظهر الكلمة الإنجليزية وتختار معناها العربي الصحيح من 4 خيارات.",
      howEn: "Read the English word and pick its Arabic meaning from 4 options.",
      whenAr: "مناسبة جداً في أول تعرّف على الكلمات الجديدة أو المراجعة السريعة.",
      whenEn: "Best for initial exposure or quick reviews.",
      avoidAr: "لا تكتفِ بها وحدها لأنها تقيس التعرف فقط لا الكتابة أو النطق.",
      avoidEn: "Do not rely on it alone since it only tests recognition."
    },
    {
      id: "r2", skill: "reading",
      nameAr: "اختيار عكسي (عربي ← إنجليزي)", nameEn: "Reverse Choice (AR to EN)",
      whyAr: "ترفع صعوبة الاستحضار وتدرّب ذهنك على تذكر الكلمة الإنجليزية نفسها.",
      whyEn: "Strengthens active retrieval of the English form from meaning.",
      howAr: "يظهر المعنى العربي وتختار الكلمة الإنجليزية المطابقة.",
      howEn: "Read the Arabic meaning and select the matching English word.",
      whenAr: "ممتازة بعد المرور الأول على كلمات الدرس.",
      whenEn: "Ideal after a first pass through the lesson.",
      avoidAr: "قد تصبح محبطة في أول دقيقة قبل ما تتعرف على الكلمة.",
      avoidEn: "Can feel frustrating before you have seen the word once."
    },
    {
      id: "r3", skill: "reading",
      nameAr: "إكمال الفراغ في جملة", nameEn: "Fill in the Blank",
      whyAr: "تعلّمك كيف تُستخدم الكلمة داخل سياق حقيقي وليس منفصلة.",
      whyEn: "Shows how the word works inside a real sentence.",
      howAr: "تقرأ جملة ينقصها فراغ وتختار الكلمة الأنسب لإكمالها.",
      howEn: "Read the sentence with a gap and pick the fitting word.",
      whenAr: "مهمة لفهم حروف الجر وموقع الكلمة في الجملة.",
      whenEn: "Great for learning placement and collocations.",
      avoidAr: "تجنّبها إذا كانت أغلب كلمات الجملة المحيطة جديدة عليك.",
      avoidEn: "Skip if too many surrounding words are still unfamiliar."
    },
    {
      id: "r4", skill: "reading",
      nameAr: "صح أو خطأ (تطابق المعنى)", nameEn: "True or False",
      whyAr: "تقيس سرعة التحقق من المعنى وتنفع كإحماء سريع.",
      whyEn: "Tests rapid meaning checks and works as a light warm-up.",
      howAr: "تُعرض كلمة ومعنى، وتقرر هل الربط بينهما صحيح أم خاطئ.",
      howEn: "Decide whether the displayed word and meaning match.",
      whenAr: "فعّالة للمراجعة الخفيفة عندما يكون وقتك قصيراً.",
      whenEn: "Useful for light review when short on time.",
      avoidAr: "لا تعتمد عليها للتقييم النهائي لأن نسبة التخمين فيها 50%.",
      avoidEn: "Avoid relying on it alone due to the 50% guessing chance."
    },
    {
      id: "r5", skill: "reading",
      nameAr: "المطابقة السريعة في عمودين", nameEn: "Match Pairs",
      whyAr: "تدرّبك على مقارنة 4 كلمات معاً بسرعة وكسر رتابة الأسئلة الفردية.",
      whyEn: "Trains fast comparison of 4 words together in one round.",
      howAr: "اضغط الكلمة الإنجليزية في عمود ثم معناها العربي في العمود المقابل.",
      howEn: "Tap an English word then its matching Arabic meaning.",
      whenAr: "رائعة لتثبيت مجموعة كلمات متقاربة داخل الدرس.",
      whenEn: "Great for reinforcing a batch of lesson words at once.",
      avoidAr: "أقل فائدة للتركيز على كلمة واحدة صعبة جداً.",
      avoidEn: "Less effective for drilling one stubborn word in depth."
    },
    {
      id: "r6", skill: "reading",
      nameAr: "تحديد نوع الكلمة", nameEn: "Part of Speech",
      whyAr: "تفهم وظيفة الكلمة النحوية (اسم/فعل/صفة) لتستخدمها في مكانها الصحيح.",
      whyEn: "Clarifies grammatical role (noun, verb, adj, etc.).",
      howAr: "تقرأ الكلمة وتختار تصنيفها النحوي الصحيح.",
      howEn: "Pick the grammatical category that fits the word.",
      whenAr: "مفيدة عند الانتقال من حفظ المفردات إلى تكوين الجمل.",
      whenEn: "Helpful when moving from single words to full sentences.",
      avoidAr: "تجنّبها إن كانت مصطلحات (اسم/فعل/صفة) تربكك في البداية.",
      avoidEn: "Skip if grammatical labels still feel confusing."
    },
    {
      id: "r7", skill: "reading",
      nameAr: "توافق المعنى في السياق", nameEn: "Context & Meaning Match",
      whyAr: "تمنع الاعتماد على ترجمة عربية حرفية واحدة وتربط المعنى بالاستخدام.",
      whyEn: "Prevents rigid one-word translation by linking usage clues.",
      howAr: "تقرأ تلميح السياق أو المرادف وتختار الكلمة الإنجليزية المطابقة.",
      howEn: "Use the usage clue or synonym to pick the English word.",
      whenAr: "ممتازة لتوسيع الفهم الدلالي وتنويع التعبير.",
      whenEn: "Best for deepening semantic nuance.",
      avoidAr: "أجّلها في أول يوم مع الكلمات الأساسية الجديدة.",
      avoidEn: "Defer on brand new basic vocabulary."
    },
    {
      id: "r8", skill: "reading",
      nameAr: "الكلمة الدخيلة", nameEn: "Odd One Out",
      whyAr: "تشحذ مهارة التصنيف ومقارنة خصائص جميع الخيارات معاً.",
      whyEn: "Sharpens categorization and careful comparison across options.",
      howAr: "تظهر 4 كلمات؛ ثلاث من نفس الفئة وواحدة مختلفة، اختر المختلفة.",
      howEn: "Select the word that does not match the class of the other three.",
      whenAr: "مفيدة لكسر الملل وتنشيط التركيز أثناء المراجعة.",
      whenEn: "Good for breaking monotony during reviews.",
      avoidAr: "لا تستخدمها وحدها لحفظ معنى كلمة لم تراها من قبل.",
      avoidEn: "Avoid as a first step for learning new meanings."
    },
    {
      id: "r9", skill: "reading",
      nameAr: "فهم المعنى من السياق", nameEn: "Context Clue",
      whyAr: "تحاكي القراءة الحقيقية عبر استنتاج معنى الكلمة داخل جملة.",
      whyEn: "Mirrors real reading by inferring meaning from a sentence.",
      howAr: "تقرأ الجملة مع إبراز الكلمة بين قوسين وتختار معناها.",
      howEn: "Read the bracketed word inside the sentence and pick its meaning.",
      whenAr: "ممتازة لتطوير القراءة العملية للقصص والمقالات.",
      whenEn: "Great for building practical reading comprehension.",
      avoidAr: "تجنّبها إذا كانت بقية كلمات الجملة غير مفهومة بعد.",
      avoidEn: "Avoid when surrounding sentence words are too hard."
    },
    {
      id: "r10", skill: "reading",
      nameAr: "البطاقة وإخفاء المعنى (استرجاع)", nameEn: "Peek & Active Recall",
      whyAr: "تجبر الذاكرة على استحضار المعنى بنفسها دون مساعدة خيارات.",
      whyEn: "Forces pure active recall with no multiple-choice cues.",
      howAr: "خمّن المعنى في ذهنك، أظهر الإجابة، ثم قيّم نفسك بصراحة.",
      howEn: "Recall mentally, reveal the answer, then self-grade honestly.",
      whenAr: "من أقوى الطرق للتثبيت طويل المدى في المراجعات اليومية.",
      whenEn: "Among the strongest methods for long-term retention.",
      avoidAr: "تجنّبها إذا كنت تكشف الإجابة بسرعة قبل التفكير.",
      avoidEn: "Avoid if you reveal answers before trying to recall."
    },

    /* Listening (10) */
    {
      id: "l1", skill: "listening",
      nameAr: "اسمع واختر المعنى العربي", nameEn: "Listen & Pick Meaning",
      whyAr: "تربط صوت الكلمة مباشرة بمعناها دون الاعتماد على تهجئتها.",
      whyEn: "Connects spoken audio directly to meaning without text cues.",
      howAr: "تسمع الكلمة (يمكن إعادتها) وتختار معناها العربي.",
      howEn: "Play the word and choose its Arabic meaning.",
      whenAr: "ضرورية لتقوية الأذن وكسر الاعتماد الكامل على العين.",
      whenEn: "Essential for ear training beyond visual reading.",
      avoidAr: "تجنّبها في الأماكن الصاخبة أو بدون سماعات.",
      avoidEn: "Skip in loud environments without headphones."
    },
    {
      id: "l2", skill: "listening",
      nameAr: "اسمع واختر الكلمة الإنجليزية", nameEn: "Listen & Pick Word",
      whyAr: "تربط بين النطق الحقيقي للكلمة وشكلها المكتوب.",
      whyEn: "Links spoken pronunciation to written spelling.",
      howAr: "تسمع الكلمة فقط ثم تختار تهجئتها الصحيحة من الخيارات.",
      howEn: "Listen to the word and pick the matching written English word.",
      whenAr: "ممتازة لكشف الكلمات التي تعرفها قراءةً وتفوتك سماعاً.",
      whenEn: "Reveals words known by sight but missed by ear.",
      avoidAr: "أجّلها مؤقتاً إذا كان جهازك في وضع الصامت.",
      avoidEn: "Defer when device audio is muted."
    },
    {
      id: "l3", skill: "listening",
      nameAr: "اسمع الجملة وأكمل الفراغ", nameEn: "Listen & Fill Blank",
      whyAr: "تحاكي فهم الكلام المتصل عندما تأتي الكلمة وسط جملة.",
      whyEn: "Simulates real speech with the word embedded in a sentence.",
      howAr: "تسمع جملة مثال وتختار الكلمة التي سقطت من الفراغ.",
      howEn: "Listen to the sentence and select the missing word.",
      whenAr: "رائعة لتدريب الانتباه السمعي في سياق طبيعي.",
      whenEn: "Great for auditory attention in natural phrasing.",
      avoidAr: "تجنّبها إذا بدت الجمل سريعة قبل إتقان الكلمة مفردة.",
      avoidEn: "Avoid if full sentences feel too fast initially."
    },
    {
      id: "l4", skill: "listening",
      nameAr: "صح أو خطأ صوتي", nameEn: "Audio True / False",
      whyAr: "تدرّبك على التحقق الفوري مما تسمعه خلال ثانية.",
      whyEn: "Trains instant verification of spoken meaning.",
      howAr: "تسمع كلمة وترى معنى مكتوباً، وتقرر هل يتطابقان أم لا.",
      howEn: "Hear a word and decide if the displayed meaning matches.",
      whenAr: "خفيفة وسريعة للمراجعة السماعية القصيرة.",
      whenEn: "Light and fast for brief audio reviews.",
      avoidAr: "لا تكتفِ بها وحدها لسهولة التخمين.",
      avoidEn: "Avoid relying on it alone because guessing is easy."
    },
    {
      id: "l5", skill: "listening",
      nameAr: "تمييز الكلمات المتشابهة سمعياً", nameEn: "Sound-Alike Choice",
      whyAr: "ترفع دقتك في التفريق بين الكلمات القريبة في النطق أو الطول.",
      whyEn: "Sharpens discrimination between close words.",
      howAr: "تسمع الكلمة وتختارها من بين بدائل متقاربة في الشكل أو الصوت.",
      howEn: "Pick the exact spoken word from close look-alike options.",
      whenAr: "مثالية عند الخلط بين كلمات متشابهة.",
      whenEn: "Ideal for resolving commonly confused words.",
      avoidAr: "تجنّبها إذا كان صوت الجهاز الحالي غير واضح للكلمات القصيرة.",
      avoidEn: "Skip if the current voice sounds muddy on short words."
    },
    {
      id: "l6", skill: "listening",
      nameAr: "اسمع بالبطيء ثم بالسرعة العادية", nameEn: "Slow vs Normal Speed",
      whyAr: "تفكك مخارج الحروف ببطء ثم تربطها بالسرعة الطبيعية.",
      whyEn: "Clarifies sounds slowly before anchoring natural speed.",
      howAr: "استمع بسرعة 0.65 ثم بسرعة 1.0 واختر المعنى الصحيح.",
      howEn: "Compare slow (0.65x) and normal (1.0x) audio, then answer.",
      whenAr: "ممتازة للكلمات الطويلة أو ذات النطق غير المتوقع.",
      whenEn: "Best for longer or trickily pronounced words.",
      avoidAr: "غير ضرورية للكلمات السهلة التي تميزها فوراً.",
      avoidEn: "Unnecessary for words already recognized effortlessly."
    },
    {
      id: "l7", skill: "listening",
      nameAr: "ترتيب الجملة المسموعة", nameEn: "Listen & Order Words",
      whyAr: "تجمع بين دقة الاستماع وإتقان ترتيب الكلمات في الجملة.",
      whyEn: "Combines careful listening with natural word order.",
      howAr: "تسمع الجملة وتضغط على الكلمات المبعثرة بالترتيب المسموع.",
      howEn: "Hear the sentence and tap the shuffled words in order.",
      whenAr: "فعّالة لالتقاط الأدوات القصيرة التي تضيع أحياناً في السماع.",
      whenEn: "Helps catch small connectors often missed in speech.",
      avoidAr: "تجنّبها عند وجود تشتيت عالٍ أو تعذّر إعادة التشغيل.",
      avoidEn: "Skip when distracted or unable to replay audio."
    },
    {
      id: "l8", skill: "listening",
      nameAr: "عدّ مرات سماع الكلمة", nameEn: "Count the Word",
      whyAr: "تدرّب الأذن الانتقائية على التقاط كلمة محددة وسط كلام متتابع.",
      whyEn: "Builds selective listening for a target word in a sequence.",
      howAr: "اسمع المقطع القصير ثم حدد كم مرة ذُكرت الكلمة المستهدفة.",
      howEn: "Listen to the clip and count target word occurrences.",
      whenAr: "مفيدة لتقوية التركيز السمعي المستمر.",
      whenEn: "Good for strengthening sustained listening focus.",
      avoidAr: "أقل ملاءمة للمراجعة السريعة جداً.",
      avoidEn: "Less suited for very rapid cramming."
    },
    {
      id: "l9", skill: "listening",
      nameAr: "مطابقة الصوت بالمعنى", nameEn: "Audio-to-Meaning Match",
      whyAr: "تحوّل الاستماع إلى لعبة مقارنة نشطة دون رؤية حروف إنجليزية.",
      whyEn: "Pairs multiple sounds with meanings purely by ear.",
      howAr: "اضغط زر صوت لتسمع الكلمة ثم اضغط معناها العربي المطابق.",
      howEn: "Tap an audio button, then tap its matching Arabic meaning.",
      whenAr: "رائعة لمراجعة 4 كلمات سمعياً معاً.",
      whenEn: "Great for reviewing 4 words together by ear.",
      avoidAr: "تجنّبها بدون سماعات أو عند الحاجة لوضع صامت.",
      avoidEn: "Avoid without headphones or when silence is required."
    },
    {
      id: "l10", skill: "listening",
      nameAr: "اسمع واختر تصنيف الكلمة", nameEn: "Listen & Classify",
      whyAr: "تربط الصوت بوظيفة الكلمة النحوية لتسريع فهم الجمل المسموعة.",
      whyEn: "Links spoken form to part of speech for faster comprehension.",
      howAr: "تسمع الكلمة بدون كتابتها ثم تختار نوعها.",
      howEn: "Hear the word without text and pick its word class.",
      whenAr: "مناسبة بعد إتقان المعاني الأساسية للدرس.",
      whenEn: "Best once core meanings are already comfortable.",
      avoidAr: "لا تناسب المبتدئ غير المعتاد على تصنيف الكلمات.",
      avoidEn: "Skip if word classes are still unfamiliar."
    },

    /* Writing (10) */
    {
      id: "w1", skill: "writing",
      nameAr: "الإملاء الصوتي (اسمع واكتب)", nameEn: "Audio Dictation",
      whyAr: "تربط السماع مباشرة بالتهجئة الدقيقة.",
      whyEn: "Directly links listening precision to accurate spelling.",
      howAr: "تسمع الكلمة (تتوفر إعادة بطيئة) وتكتب حروفها كاملة.",
      howEn: "Listen to the word and type its complete spelling.",
      whenAr: "ممتازة بعد معرفة المعنى لتثبيت الإملاء.",
      whenEn: "Best after learning meaning to lock down spelling.",
      avoidAr: "لا تناسب أول تعرّف على كلمة جديدة أو بدون صوت.",
      avoidEn: "Avoid on brand new exposures or without audio."
    },
    {
      id: "w2", skill: "writing",
      nameAr: "الترجمة الكتابية (عربي ← إنجليزي)", nameEn: "Type Translation",
      whyAr: "تختبر الحفظ الحقيقي لأنك تنتج الكلمة كاملة بدون تلميح.",
      whyEn: "Tests true mastery by producing the word with zero hints.",
      howAr: "يظهر المعنى العربي وتكتب الكلمة الإنجليزية من ذاكرتك.",
      howEn: "Read the Arabic cue and type the exact English word.",
      whenAr: "عند التأكد من قدرتك على كتابة الكلمة في رسالة أو اختبار.",
      whenEn: "When verifying active written recall.",
      avoidAr: "تجنّبها مع الكلمات الجديدة جداً لتقليل الإحباط.",
      avoidEn: "Avoid before initial familiarization."
    },
    {
      id: "w3", skill: "writing",
      nameAr: "الحروف الناقصة", nameEn: "Missing Letters",
      whyAr: "جسر متدرج بين الاختيار من متعدد والكتابة الحرة.",
      whyEn: "Smooth bridge between multiple choice and free typing.",
      howAr: "تظهر الكلمة ناقصة بعض الحروف وتكتبها كاملة بشكل صحيح.",
      howEn: "Use the partial-letter hint to type the full word.",
      whenAr: "مفيدة للتهجئة الصعبة أو للمبتدئين.",
      whenEn: "Useful for tricky spellings or easing into typing.",
      avoidAr: "لا تكتفِ بها إذا كان هدفك كتابة حرة بلا تلميح.",
      avoidEn: "Do not stop here if aiming for unhinted typing."
    },
    {
      id: "w4", skill: "writing",
      nameAr: "إعادة ترتيب الحروف", nameEn: "Unscramble Letters",
      whyAr: "تقلل أخطاء قلب الحروف وتنشّط الذاكرة البصرية لتسلسلها.",
      whyEn: "Reduces transposition typos by drilling letter order.",
      howAr: "اضغط الحروف المبعثرة بالترتيب الصحيح لتكوين الكلمة.",
      howEn: "Tap the scrambled letters in order to form the word.",
      whenAr: "فعّالة للكلمات المتوسطة والطويلة.",
      whenEn: "Helpful for medium and longer words.",
      avoidAr: "سهلة أكثر من اللازم مع الكلمات ذات حرفين أو ثلاثة.",
      avoidEn: "Too trivial for 2-3 letter words."
    },
    {
      id: "w5", skill: "writing",
      nameAr: "اكتشاف وتصحيح الخطأ الإملائي", nameEn: "Spot & Fix the Typo",
      whyAr: "تدرّب عينك على رصد الأخطاء الإملائية الدقيقة وتصحيحها.",
      whyEn: "Trains your eye to catch and repair subtle typos.",
      howAr: "تظهر الكلمة بخطأ بسيط وعليك كتابة التهجئة الصحيحة.",
      howEn: "Inspect the misspelled word and type the correct version.",
      whenAr: "ممتازة أثناء المراجعة لتنظيف الأخطاء المتكررة.",
      whenEn: "Great during review to clear recurring spelling slips.",
      avoidAr: "تجنّبها في أول مرور على الكلمة حتى لا يعلق الشكل الخاطئ.",
      avoidEn: "Avoid on first exposure so the wrong form does not stick."
    },
    {
      id: "w6", skill: "writing",
      nameAr: "إكمال الجملة كتابةً", nameEn: "Type in the Blank",
      whyAr: "تجمع بين فهم السياق والإنتاج الكتابي الحر.",
      whyEn: "Combines context understanding with active spelling.",
      howAr: "تقرأ جملة فيها فراغ وتكتب الكلمة الناقصة بنفسك.",
      howEn: "Read the blanked sentence and type the missing word.",
      whenAr: "مناسبة منتصف وآخر الدرس لتثبيت المعنى والإملاء معاً.",
      whenEn: "Best mid-to-late in a lesson for combined recall.",
      avoidAr: "تجنّبها إن كنت تستخدم الهاتف بيد واحدة وتفضل النقر فقط.",
      avoidEn: "Skip when you prefer quick tapping over typing."
    },
    {
      id: "w7", skill: "writing",
      nameAr: "بناء الجملة من بنك الكلمات", nameEn: "Build Sentence (Word Bank)",
      whyAr: "تنمّي حس ترتيب الجملة الإنجليزية دون إرهاق الكتابة الحرفية.",
      whyEn: "Builds English word-order intuition without typing fatigue.",
      howAr: "تقرأ المعنى العربي وتضغط على الكلمات الإنجليزية بالترتيب الصحيح.",
      howEn: "Read the Arabic clue and tap English word tiles in order.",
      whenAr: "مريحة جداً على الجوال لبناء الجمل السليمة.",
      whenEn: "Very comfortable on mobile for grammar order.",
      avoidAr: "لا تختبر دقة الإملاء لأن الكلمات مكتوبة أمامك.",
      avoidEn: "Does not test spelling since words remain visible."
    },
    {
      id: "w8", skill: "writing",
      nameAr: "تثبيت الكلمة في قالب الاستخدام", nameEn: "Write in Form Pattern",
      whyAr: "تربط الكلمة بالقالب النحوي المحيط بها لتكتب بتلقائية.",
      whyEn: "Anchors the grammatical frame around the target word.",
      howAr: "تظهر الكلمة العربية مع قالب استخدام قصير وتكتب الكلمة المناسبة.",
      howEn: "Use the short phrase pattern and meaning to type the word.",
      whenAr: "مفيدة لمن يعرف الكلمات ويحتار في موضعها بالجملة.",
      whenEn: "Helpful when placement in sentences feels uncertain.",
      avoidAr: "تجنّبها عند الرغبة في مراجعة سريعة بدون كتابة.",
      avoidEn: "Skip during quick recognition-only sessions."
    },
    {
      id: "w9", skill: "writing",
      nameAr: "الكتابة السريعة (مؤقت 5 ثوانٍ)", nameEn: "Speed Typing (5s)",
      whyAr: "تسرّع الاستحضار الذهني وتقلل التردد عند الكتابة.",
      whyEn: "Improves retrieval speed and cuts hesitation.",
      howAr: "يظهر المعنى مع عدّاد 5 ثوانٍ؛ اكتب الكلمة قبل انتهاء الوقت.",
      howEn: "Type the English word before the 5-second timer ends.",
      whenAr: "ممتعة لاختبار الكلمات التي تتقنها بالفعل.",
      whenEn: "Good fluency challenge for already-learned words.",
      avoidAr: "لا تستخدمها مع كلمات جديدة أو عند الانزعاج من الضغط الزمني.",
      avoidEn: "Avoid on new words or if timers feel stressful."
    },
    {
      id: "w10", skill: "writing",
      nameAr: "النسخ التفاعلي للتثبيت", nameEn: "Interactive Copy & Type",
      whyAr: "تثبّت شكل الحروف بالكتابة المباشرة مع تصحيح لوني فوري.",
      whyEn: "Builds visual and muscle memory with live letter checks.",
      howAr: "انسخ الكلمة الظاهرة؛ الأخضر يبيّن الصحيح والأحمر الخطأ فوراً.",
      howEn: "Copy the visible word with green/red feedback per letter.",
      whenAr: "ممتازة للمبتدئين أو الكلمات الطويلة في أول مرة.",
      whenEn: "Ideal for beginners or first encounter with long words.",
      avoidAr: "لا تقيس الحفظ الفعلي لأن الكلمة مرئية أمامك.",
      avoidEn: "Does not measure memory since the word is shown."
    },

    /* Speaking (10) */
    {
      id: "s1", skill: "speaking",
      nameAr: "انطق الكلمة", nameEn: "Read Aloud",
      whyAr: "تحوّل المعرفة الصامتة إلى نطق جاهز للاستخدام في المحادثة.",
      whyEn: "Converts passive vocabulary into active spoken use.",
      howAr: "اضغط المايك وانطق الكلمة (أو استخدم التقييم الذاتي إن لزم).",
      howEn: "Tap the mic and say the word (or self-check).",
      whenAr: "في مكان هادئ لكسر حاجز النطق بصوت مسموع.",
      whenEn: "Best in a quiet space to build vocal confidence.",
      avoidAr: "تجنّبها في الأماكن العامة؛ اختر قالب بدون مايك.",
      avoidEn: "Skip in public spaces; use the No-Mic preset."
    },
    {
      id: "s2", skill: "speaking",
      nameAr: "إعادة نطق الجملة", nameEn: "Sentence Shadowing",
      whyAr: "تحسّن الإيقاع والنبرة وانسيابية ربط الكلمات.",
      whyEn: "Improves rhythm, intonation, and connected fluency.",
      howAr: "اسمع الجملة كاملة ثم كررها بصوتك بنفس الانسيابية.",
      howEn: "Listen to the example sentence and repeat it promptly.",
      whenAr: "فعّالة لتقليل التوقفات أثناء التحدث.",
      whenEn: "Effective for smoother spoken phrasing.",
      avoidAr: "لا تناسب الأماكن المزدحمة أو الكلمات الجديدة تماماً.",
      avoidEn: "Avoid in noisy rooms or before learning key words."
    },
    {
      id: "s3", skill: "speaking",
      nameAr: "ترجم بصوتك (عربي ← نطق إنجليزي)", nameEn: "Speak Translation",
      whyAr: "تحاكي المحادثة الفعلية بالانتقال الفوري من المعنى للنطق.",
      whyEn: "Mirrors real conversation from idea directly to speech.",
      howAr: "يظهر المعنى العربي فقط وتنطق الكلمة الإنجليزية في المايك.",
      howEn: "See only the Arabic cue and pronounce the English word.",
      whenAr: "مرحلة متقدمة لتسريع الاستحضار الشفهي.",
      whenEn: "Late-lesson drill for fast spoken recall.",
      avoidAr: "تجنّبها إذا ما زلت غير واثق من الكلمة أو بلا خصوصية.",
      avoidEn: "Avoid without privacy or before knowing the word."
    },
    {
      id: "s4", skill: "speaking",
      nameAr: "المقطع المشدد وعدد المقاطع", nameEn: "Word Stress & Syllables",
      whyAr: "النبرة الصحيحة تجعل كلامك مفهوماً فوراً للمستمع.",
      whyEn: "Accurate stress makes spoken English clearer immediately.",
      howAr: "اسمع الكلمة واستعن برمز النطق ثم اختر المقطع المشدد أو عدد المقاطع.",
      howEn: "Listen and pick the stressed syllable or syllable count.",
      whenAr: "مفيدة جداً للكلمات ذات المقطعين فأكثر.",
      whenEn: "Most helpful for multi-syllable words.",
      avoidAr: "تجنّبها عند العجلة والتركيز على المعاني الأساسية فقط.",
      avoidEn: "Skip when rushing through basic meaning review."
    },
    {
      id: "s5", skill: "speaking",
      nameAr: "مطابقة الرمز الصوتي (IPA)", nameEn: "Phonetic (IPA) Match",
      whyAr: "تعلّمك قراءة الرموز الصوتية لتعرف نطق الكلمة من القاموس.",
      whyEn: "Teaches dictionary symbols for reading pronunciations.",
      howAr: "يظهر الرمز الصوتي بين شرطتين وتختار الكلمة المطابقة.",
      howEn: "Match the phonetic transcription to the right word.",
      whenAr: "ممتازة لضبط مخارج الحروف الصعبة.",
      whenEn: "Helpful for mastering tricky vowel sounds.",
      avoidAr: "يمكن تعطيلها إذا لم ترغب في تعلم رموز IPA حالياً.",
      avoidEn: "Disable if you prefer skipping phonetic symbols now."
    },
    {
      id: "s6", skill: "speaking",
      nameAr: "انطق قبل ما تسمع ثم قارن", nameEn: "Blind Speak & Compare",
      whyAr: "تكشف أخطاء النطق التي يخفيها التقليد المباشر بعد سماع الصوت.",
      whyEn: "Exposes pronunciation gaps hidden by immediate echoing.",
      howAr: "انطق الكلمة من الكتابة أولاً ثم اضغط (اسمع وقارن).",
      howEn: "Speak first from text only, then listen and compare.",
      whenAr: "لاختبار دقة قراءتك الحقيقية للكلمات.",
      whenEn: "Best for checking real reading-aloud accuracy.",
      avoidAr: "تجنّبها إذا كنت لم تعتد على قواعد نطق الحروف بعد.",
      avoidEn: "Skip if basic phonics still feels unfamiliar."
    },
    {
      id: "s7", skill: "speaking",
      nameAr: "إكمال الجملة صوتياً", nameEn: "Speak the Missing Word",
      whyAr: "تدرّبك على التفكير في السياق ونطق الكلمة المناسبة تلقائياً.",
      whyEn: "Trains completing thoughts aloud inside context.",
      howAr: "تقرأ الجملة الناقصة وتنطق الكلمة المطلوبة فقط.",
      howEn: "Read the blanked sentence and say only the missing word.",
      whenAr: "لتنشيط المفردات داخل جمل يومية.",
      whenEn: "Ideal for activating words in speech.",
      avoidAr: "تجنّبها في الأماكن العامة أو الصامتة.",
      avoidEn: "Skip in quiet shared spaces."
    },
    {
      id: "s8", skill: "speaking",
      nameAr: "النطق المتسلسل السريع (3 كلمات)", nameEn: "Speed Naming (3 Words)",
      whyAr: "تدرّبك على الانتقال السريع بين أصوات مختلفة بدون تعثر.",
      whyEn: "Practices rapid smooth transitions across 3 words.",
      howAr: "تظهر 3 كلمات متتالية تنطقها وراء بعض ثم تقيّم وضوحك.",
      howEn: "Pronounce the 3 queued words cleanly in sequence.",
      whenAr: "ممتازة كإحماء قبل محادثة أو اجتماع.",
      whenEn: "Good warm-up before speaking English.",
      avoidAr: "تجنّبها مع الكلمات الجديدة التي لا تعرف نطقها.",
      avoidEn: "Avoid for brand new words."
    },
    {
      id: "s9", skill: "speaking",
      nameAr: "قراءة متدرجة (بطيء ثم عادي)", nameEn: "Graded Speed Speech",
      whyAr: "تضبط مخارج الحروف ببطء ثم تنقلها لسرعة طبيعية.",
      whyEn: "Refines articulation slowly before natural pace.",
      howAr: "انطق ببطء مع المرجع 0.65 ثم بالسرعة العادية 1.0.",
      howEn: "Speak slowly with 0.65x ref, then normally with 1.0x ref.",
      whenAr: "مفيدة للكلمات الطويلة أو الصعبة نطقاً.",
      whenEn: "Best for long or tongue-twisting words.",
      avoidAr: "غير ضرورية للكلمات القصيرة المتقنة.",
      avoidEn: "Unnecessary for short easy words."
    },
    {
      id: "s10", skill: "speaking",
      nameAr: "سجّل وقارن نطقك", nameEn: "Record & Compare",
      whyAr: "سماع تسجيلك يكشف فوراً الفرق بين نطقك والنطق المرجعي.",
      whyEn: "Playback reveals subtle gaps compared to the reference.",
      howAr: "سجّل صوتك محلياً على جهازك ثم استمع لتسجيلك وبعده للمرجع.",
      howEn: "Record locally in browser, replay yours, then replay reference.",
      whenAr: "الأقوى لضبط اللكنة في جلسة خاصة وهادئة.",
      whenEn: "Strongest tool for private accent polishing.",
      avoidAr: "تجنّبها إذا كنت ترفض إذن المايك أو في مكان مزدحم.",
      avoidEn: "Skip if mic permission is denied or in noisy rooms."
    }
  ];

  var PRESETS = {
    starter: {
      ar: "بداية سريعة", en: "Quick Start",
      ids: ["r1", "r2", "r5", "r10", "l1", "l2", "w3", "w10"]
    },
    "no-mic": {
      ar: "بدون مايك (مكان عام)", en: "No Mic (Public)",
      disableSkills: ["speaking"]
    },
    spelling: {
      ar: "تركيز على الإملاء", en: "Spelling Focus",
      ids: ["w1", "w2", "w3", "w4", "w5", "w6", "w9", "w10", "l2", "l7"]
    },
    all: {
      ar: "شامل (40 طريقة)", en: "All 40 Methods",
      ids: METHODS.map(function (m) { return m.id; })
    }
  };

  window.VocabMethodsCatalog = {
    SKILLS: SKILLS,
    METHODS: METHODS,
    PRESETS: PRESETS
  };
})();
