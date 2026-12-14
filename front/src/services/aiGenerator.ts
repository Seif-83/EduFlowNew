import { GeneratedLessonData } from '../types/database';
import { generateLessonWithGemini, isEnglishText } from './geminiService';

export async function generateLessonContent(params: {
  lesson: string;
  grade: string;
  difficulty: string;
  questionsCount: number;
  studentName: string;
  parentEmail: string;
  studentId: string;
}): Promise<GeneratedLessonData> {
  const { lesson, grade, difficulty, questionsCount } = params;

  // 1. Direct Gemini AI generation
  try {
    const geminiResult = await generateLessonWithGemini(params);
    if (geminiResult && geminiResult.questions.length > 0) {
      return geminiResult;
    }
  } catch (err) {
    console.info('Gemini fallback to local generator:', err);
  }

  // 3. Fallback: Local realistic generation
  await new Promise((resolve) => setTimeout(resolve, 1200));

  if (isEnglishText(lesson)) {
    const isMathEn = /algebra|equation|geometry|calculus|math|trigonometry|linear|quadratic/i.test(lesson);
    const isPhysicsEn = /physics|motion|force|newton|energy|velocity|acceleration|gravity|ohm/i.test(lesson);
    const isChemEn = /chem|atom|periodic|reaction|electron|bond|molecule|acid/i.test(lesson);
    const isBioEn = /bio|cell|heart|blood|respirat|plant|organ|dna/i.test(lesson);

    let summaryEn = '';
    let keyPointsEn: string[] = [];
    let flashcardsEn: { front: string; back: string }[] = [];

    if (isMathEn) {
      summaryEn = `This lesson on "${lesson}" covers core algebraic and mathematical reasoning. You will learn how to simplify expressions, solve equations step-by-step, verify solutions by substitution, and apply formulas to real-world problems.`;
      keyPointsEn = [
        'Identifying variables, constants, coefficients, and equation degree.',
        'Simplifying expressions and balancing both sides of an equation.',
        'Checking solutions accurately by substituting back into the original equation.',
        'Translating word problems into clean algebraic models.',
      ];
      flashcardsEn = [
        { front: 'What is a variable in algebra?', back: 'A symbol (such as x or y) that represents an unknown or changing numerical value.' },
        { front: 'What is the golden rule of solving equations?', back: 'Whatever operation you perform on one side of the equation, you must perform on the other side.' },
        { front: 'What is the quadratic formula?', back: 'x = [-b ± √(b² - 4ac)] / (2a), where a ≠ 0.' },
        { front: 'How do you verify a solution?', back: 'Substitute the found value back into the original equation and check that both sides are equal.' },
      ];
    } else if (isPhysicsEn) {
      summaryEn = `This lesson on "${lesson}" explores the fundamental principles of physics, focusing on the relationships between physical quantities, forces, motion, and energy, along with standard SI units and graphical interpretation.`;
      keyPointsEn = [
        'Core physical quantities and their standard SI units.',
        'Direct and inverse relationships in motion and force equations.',
        'Real-world applications of Newton’s laws and energy conservation.',
        'Interpreting distance-time and velocity-time graphs accurately.',
      ];
      flashcardsEn = [
        { front: 'What is uniform velocity?', back: 'Covering equal displacements in equal intervals of time, with zero acceleration.' },
        { front: 'State Newton’s First Law of Motion.', back: 'An object remains at rest or in uniform straight-line motion unless acted upon by a net external force.' },
        { front: 'What is the difference between mass and weight?', back: 'Mass is constant everywhere, while weight is the gravitational force acting on mass and varies with gravity.' },
        { front: 'What is the formula for acceleration?', back: 'a = (v₂ - v₁) / Δt.' },
      ];
    } else if (isChemEn) {
      summaryEn = `This lesson on "${lesson}" examines the structure of matter at the atomic level, electron energy levels, chemical bonding, and periodic trends across groups and periods.`;
      keyPointsEn = [
        'Atomic nucleus structure: positively charged protons and neutral neutrons.',
        'Electron configuration rules across energy shells (2n²).',
        'Valency and ionic vs. covalent chemical bonding.',
        'Periodic trends in atomic radius, electronegativity, and metallic character.',
      ];
      flashcardsEn = [
        { front: 'What is the atomic number?', back: 'The number of protons in the nucleus of an atom, which defines the chemical element.' },
        { front: 'Why is an atom electrically neutral?', back: 'Because the number of positively charged protons equals the number of negatively charged electrons.' },
        { front: 'What is a covalent bond?', back: 'A chemical bond formed between non-metals by sharing pairs of valence electrons.' },
        { front: 'How many electrons can the second shell (L) hold?', back: 'Up to 8 electrons, following the 2n² rule for n = 2.' },
      ];
    } else if (isBioEn) {
      summaryEn = `This lesson on "${lesson}" focuses on biological structures and vital physiological processes, explaining how cells, tissues, and organs work together to maintain homeostasis.`;
      keyPointsEn = [
        'Key anatomical structures and their specialized functions.',
        'Transport and exchange of gases and nutrients across membranes.',
        'Cellular components and their role in maintaining internal balance.',
        'Healthy habits and biological mechanisms that protect the organism.',
      ];
      flashcardsEn = [
        { front: 'What is the basic unit of life?', back: 'The cell, which carries out all essential metabolic and reproductive functions.' },
        { front: 'What is homeostasis?', back: 'The ability of a living organism to maintain a stable internal environment.' },
        { front: 'How do arteries differ from veins?', back: 'Arteries have thick walls carrying blood away from the heart; veins have valves returning blood to the heart.' },
        { front: 'What is the role of hemoglobin?', back: 'An iron-containing protein in red blood cells that binds and transports oxygen.' },
      ];
    } else {
      summaryEn = `This comprehensive study unit on "${lesson}" introduces the core concepts, definitions, and practical applications in a clear, structured way designed to strengthen understanding and exam readiness.`;
      keyPointsEn = [
        `Core principles and foundational definitions of ${lesson}.`,
        'Connecting theoretical rules to real-world problem solving.',
        'Essential terminology and formulas required for assessments.',
        'Step-by-step strategies for quick review and accurate recall.',
      ];
      flashcardsEn = [
        { front: `What is the main idea of "${lesson}"?`, back: `It establishes the core rules and relationships used to analyze and solve problems in this topic.` },
        { front: `How is "${lesson}" applied in practice?`, back: 'By breaking complex problems into clear, logical steps and verifying each result.' },
        { front: `What is a common mistake to avoid in "${lesson}"?`, back: 'Skipping intermediate verification steps or confusing closely related terms.' },
        { front: `What is the best way to master "${lesson}"?`, back: 'Combine conceptual understanding with consistent practice on varied exam questions.' },
      ];
    }

    const poolEn = [
      {
        q: `Which statement best describes the core concept of "${lesson}"?`,
        choices: [
          'A foundational principle that accurately explains and models the topic',
          'An untested guess with no practical application',
          'A rule that never applies to real-world problems',
          'A concept valid only when all variables are ignored',
        ],
        correctIndex: 0,
        explanation: 'A foundational principle provides a consistent framework for understanding and solving problems.',
      },
      {
        q: `When applying the rules of "${lesson}", what is the most reliable way to ensure accuracy?`,
        choices: [
          'Follow step-by-step logic and verify the final result',
          'Skip intermediate steps and guess the answer',
          'Ignore units, signs, and boundary conditions',
          'Memorize one example without understanding the rule',
        ],
        correctIndex: 0,
        explanation: 'Step-by-step reasoning and verification prevent sign, unit, and conceptual errors.',
      },
      {
        q: `What is the primary goal of studying "${lesson}"?`,
        choices: [
          'Building analytical thinking and applying concepts to solve problems',
          'Rote memorization without understanding',
          'Avoiding practical applications',
          'Ignoring how concepts connect to each other',
        ],
        correctIndex: 0,
        explanation: 'True mastery comes from understanding how concepts work and applying them effectively.',
      },
      {
        q: `Which factor is shared by all standard problems in "${lesson}"?`,
        choices: [
          'They follow consistent underlying rules and relationships',
          'They have completely random, unpredictable outcomes',
          'They cannot be checked or verified',
          'They depend purely on luck',
        ],
        correctIndex: 0,
        explanation: 'Consistent rules allow you to analyze new problems systematically.',
      },
      {
        q: `If you want to verify a conclusion about "${lesson}", what should you do first?`,
        choices: [
          'Check the given data and test the result against the core rule',
          'Assume the first guess is always right',
          'Disregard contradicting evidence',
          'Avoid reviewing your work',
        ],
        correctIndex: 0,
        explanation: 'Testing against the given data and core rule confirms whether a conclusion holds.',
      },
    ];

    const questionsEn = [];
    for (let i = 0; i < questionsCount; i++) {
      const t = poolEn[i % poolEn.length];
      questionsEn.push({
        question: `Question ${i + 1}: ${t.q}`,
        choices: t.choices,
        correctIndex: t.correctIndex,
        explanation: t.explanation,
      });
    }

    return {
      title: lesson,
      grade,
      difficulty,
      summary: summaryEn,
      keyPoints: keyPointsEn,
      flashcards: flashcardsEn,
      questions: questionsEn,
    };
  }

  // Determine subject flavor
  const isBiology = /قلب|دوري|دم|تنفس|خلية|كائن|نبات|عضل/i.test(lesson);
  const isPhysics = /حركة|سرعة|نيوتن|طاقة|قوة|فيزياء|عجلة|جاذبية/i.test(lesson);
  const isChemistry = /ذرة|كيمياء|جدول|تفاعل|عنصر|مركب|إلكترون/i.test(lesson);
  const isMath = /معادلة|جبر|هندسة|تفاضل|مثلث|تربيعي|حساب/i.test(lesson);

  let keyPoints: string[] = [];
  let summary = '';
  let flashcards = [];

  if (isBiology) {
    summary = `درس "${lesson}" يعتبر من أهم موضوعات ${grade}. يركز على بنية الجهاز وأعضائه الأساسية، وتكامل الوظائف الحيوية لنقل الغازات والمغذيات، مع الحفاظ على التوازن الداخلي للجسم ومقاومة الأمراض عبر آليات دفاعية متطورة.`;
    keyPoints = [
      'الأعضاء الرئيسية وبنيتها التشريحية الدقيقة وتكاملها الوظيفي.',
      'مسارات الانتقال الحيوي والتبادل الغازي والغذائي بين الخلايا والأوعية.',
      'أهمية السوائل الحيوية ومكوناتها الخلوية في الحفاظ على ثبات البيئة الداخلية.',
      'العادات الصحية والتغذية السليمة للوقاية من الاضطرابات الشائعة.',
    ];
    flashcards = [
      { front: 'ما الوظيفة الأساسية للقلب؟', back: 'مضخة عضلية مجوفة تدفع الدم غير المؤكسج للرئتين والدم المؤكسج لجميع أنسجة الجسم.' },
      { front: 'ما الفرق بين الشرايين والأوردة؟', back: 'الشرايين جدرانها سميكة وتحمل الدم من القلب، والأوردة ذات صمامات وتعيد الدم إلى القلب.' },
      { front: 'ما دور الصفائح الدموية؟', back: 'أجزاء خلوية تلعب دوراً محورياً في تجلط الدم وتكوين السدادة الواقية لمنع النزيف.' },
      { front: 'ما وظيفة الهيموجلوبين؟', back: 'بروتين غني بالحديد في كرات الدم الحمراء، يرتبط بالأكسجين في الرئتين ويوزعه على خلايا الجسم.' },
    ];
  } else if (isPhysics) {
    summary = `يتناول درس "${lesson}" المبادئ الفيزيائية الأساسية في ${grade}. نناقش فيه العلاقات الرياضية بين القوى، المؤثرات الخارجية، الطاقة والسرعة، وكيفية التعبير عنها بيانيا ومختبرياً.`;
    keyPoints = [
      'تعريف الكميات الفيزيائية الأساسية ووحدات قياسها في النظام الدولي.',
      'العلاقة الطردية والعكسية بين المتغيرات في معادلات الحركة.',
      'تطبيقات واقعية لقوانين نيوتن وحفظ الطاقة في حياتنا اليومية.',
      'الرسم البياني للمسافة والزمن وكيفية استنتاج الميل وحساب السرعة والعجلة.',
    ];
    flashcards = [
      { front: 'ما تعريف السرعة المنتظمة؟', back: 'قطع إزاحات أو مسافات متساوية في أزمنة متساوية، وتكون العجلة في هذه الحالة مساوية للصفر.' },
      { front: 'ما نص القانون الأول لنيوتن؟', back: 'يظل الجسم على حالته من سكون أو حركة منتظمة في خط مستقيم ما لم تؤثر عليه قوة محصلة تغير من حالته.' },
      { front: 'ما الفرق بين الكتلة والوزن؟', back: 'الكتلة مقدار ثابت لا يتغير بتغير المكان، بينما الوزن قوة جذب الأرض وتتغير بتغير الجاذبية.' },
      { front: 'ما قانون العجلة الرياضي؟', back: 'العجلة (a) = (السرعة النهائية v2 - السرعة الابتدائية v1) ÷ التغير في الزمن Δt.' },
    ];
  } else if (isChemistry) {
    summary = `في هذا الدرس من ${grade}، نتعمق في "${lesson}". نستعرض تركيب المادة على المستوى المجهري، مستويات الطاقة الرئيسية والفرعية، وأسس تدرج الخواص الكيميائية.`;
    keyPoints = [
      'النواة ومحتوياتها من بروتونات موجبة ونيوترونات متعادلة الشحنة.',
      'قواعد التوزيع الإلكتروني في مستويات الطاقة السبعة (2n²).',
      'التكافؤ والروابط الكيميائية الأيونية والتساهمية.',
      'تدرج خواص الحجم الذري والسالبية الكهربية والفلزية عبر الدورات والمجموعات.',
    ];
    flashcards = [
      { front: 'ما هو العدد الذري؟', back: 'هو عدد البروتونات الموجبة الموجودة داخل نواة الذرة، وهو يحدد هوية العنصر الكيميائي.' },
      { front: 'لماذا الذرة متعادلة كهربياً؟', back: 'لأن عدد البروتونات الموجبة داخل النواة يتساوى بدقة مع عدد الإلكترونات السالبة التي تدور حولها.' },
      { front: 'ما هي الرابطة التساهمية؟', back: 'رابطة كيميائية تنشأ بين اللافلزات عن طريق مشاركة كل ذرة بعدد من إلكترونات التكافؤ.' },
      { front: 'كم إلكترون يتشبع به المستوى الثاني L؟', back: 'يتشبع بـ 8 إلكترونات وفق العلاقة 2n² حيث n=2.' },
    ];
  } else if (isMath) {
    summary = `يركز هذا الموضوع في ${grade} على مفاهيم "${lesson}". نتدرب على استراتيجيات الحل الجبري والتمثيل البياني والتحقق من صحة النتائج عبر خطوات برهانية متسلسلة.`;
    keyPoints = [
      'تحديد نوع المعادلة أو العلاقة الرياضية ودرجتها ومجال تعريفها.',
      'الخطوات الجبرية للتبسيط ونقل الحدود وإيجاد قيمة المتغير المجهول.',
      'التحقق من صحة الحل بالتعويض في المعادلة الأصلية.',
      'الربط بالمسائل الحياتية والنماذج التطبيقية.',
    ];
    flashcards = [
      { front: 'ما هو القانون العام لحل المعادلة التربيعية؟', back: 'x = [-b ± √(b² - 4ac)] / (2a) حيث a ≠ 0.' },
      { front: 'ما هو المميز وما دلالته؟', back: 'المميز Δ = b² - 4ac؛ إذا كان موجباً فالحلان حقيقيان، وصفراً حل واحد، وسالباً مركبان.' },
      { front: 'ما ميل الخط المستقيم الموازي لمحور السينات؟', back: 'ميله يساوي صفراً، وميل الموازي لمحور الصادات غير معرف.' },
      { front: 'ما حاصل ضرب ميلي مستقيمين متعامدين؟', back: 'حاصل ضرب ميليهما يساوي -1 (m1 × m2 = -1).' },
    ];
  } else {
    summary = `شرح شامل ومبسط لدرس "${lesson}" المقرر لطلاب ${grade} بمستوى "${difficulty}". يستعرض المفاهيم الجوهرية والتطبيقات العلمية بأسلوب شائق يرسخ الفهم والتفوق الأكاديمي.`;
    keyPoints = [
      'المفاهيم والنظريات الأساسية المرتبطة بموضوع الدرس.',
      'الربط العملي بين الجانب النظري والتطبيقات الواقعية.',
      'أهم المصطلحات العلمية الواجب إتقانها للاختبارات الرسمية.',
      'نصائح ذهبية وطرق استذكار واسترجاع سريعة للأفكار الرئيسية.',
    ];
    flashcards = [
      { front: `ما الفكرة الجوهرية لـ "${lesson}"؟`, back: `هي القاعدة الأساسية التي تبنى عليها بقية القوانين والمفاهيم في هذا الفصل الدراسي.` },
      { front: `كيف نطبق "${lesson}" في الحياة العملية؟`, back: `من خلال الملاحظة الدقيقة وتطبيق القواعد المنظمة والتجريب المنهجي.` },
      { front: `ما أهم تحدٍ قد يواجه الطالب في هذا الدرس؟`, back: `الخلط بين المفاهيم المتقاربة، ويتم التغلب عليه بالتدريب المستمر وحل الأسئلة.` },
      { front: `ما نصيحة المعلم للتفوق في "${lesson}"؟`, back: `الربط بين الفهم والاستنتاج وحل المسائل دون الاكتفاء بالحفظ المجرد.` },
    ];
  }

  // Generate dynamic quiz questions based on questionsCount
  const pool = [
    {
      q: `أي من العبارات التالية تصف بدقة المفهوم الأساسي في موضوع "${lesson}"؟`,
      choices: [
        'هو الأساس العلمي الذي يفسر الظاهرة بدقة وتوازن',
        'مجرد فرضية نظرية غير قابلة للاختبار',
        'علاقة عكسية دائماً ولا تنطبق على الواقع',
        'مفهوم ينطبق فقط في ظروف مستحيلة التحقق',
      ],
      correctIndex: 0,
      explanation: 'التعريف العلمي المعتمد يوضح أن المفهوم هو الأساس التطبيقي للظاهرة العلمية.',
    },
    {
      q: `عند تطبيق قواعد "${lesson}" بمستوى ${difficulty}، ما النتيجة المترتبة عند زيادة المدخلات؟`,
      choices: [
        'تحدث زيادة متناسبة ومتسقة مع القوانين الحاكمة',
        'تتلاشى المادة كلياً دون أي أثر',
        'يحدث انخفاض عشوائي لا يمكن قياسه',
        'تتوقف القوانين الفيزيائية عن العمل',
      ],
      correctIndex: 0,
      explanation: 'العلاقة التناسبية تضمن استقرار ووضوح النواتج وفق القواعد المقررة بالمنهج.',
    },
    {
      q: `العنصر الأهم الذي يضمن نجاح تطبيق تجارب "${lesson}" هو:`,
      choices: [
        'الدقة في القياس ومراعاة شروط التجربة',
        'التخمين العشوائي للنتائج',
        'تجاهل التغيرات في درجات الحرارة أو المتغيرات',
        'إلغاء خطوات المراجعة والتدقيق',
      ],
      correctIndex: 0,
      explanation: 'الضبط التجريبي والدقة في القياس هما حجر الأساس في العلوم الطبيعية والرياضيات.',
    },
    {
      q: `وفقاً للمقرر الدراسي لـ ${grade}، ما الهدف الأسمى من دراسة هذا الدرس؟`,
      choices: [
        'بناء التفكير النقدي وتطبيقه في حل المشكلات الحياتية',
        'الحفظ الصم دون فهم الاستنتاجات',
        'اجتياز الامتحان فقط ونسيان المفاهيم بعدها',
        'إلغاء التفكير التحليلي والابتكار',
      ],
      correctIndex: 0,
      explanation: 'منظومة التعليم الحديثة تهدف لترسيخ مهارات الفهم والتفكير الإبداعي والتحليلي.',
    },
    {
      q: `ما العامل المشترك بين جميع الحالات المدروسة في "${lesson}"؟`,
      choices: [
        'خضوعها لنفس القوانين والنظريات العلمية الثابتة',
        'اختلافها الكامل دون أي قاعدة تجمعها',
        'عدم إمكانية التنبؤ بسلوكها مستقبلاً',
        'اعتمادها على الصدفة البحتة',
      ],
      correctIndex: 0,
      explanation: 'القوانين العلمية تتسم بالعمومية والثبات عند ثبوت الظروف والعوامل المحيطة.',
    },
    {
      q: `أي مما يلي يعتبر تطبيقاً مباشراً لـ "${lesson}" في التكنولوجيا والطب الحديث؟`,
      choices: [
        'تطوير أجهزة الفحص المتقدمة والأنظمة الذكية',
        'إيقاف الأبحاث العلمية والاستغناء عن التكنولوجيا',
        'العودة للأساليب البدائية في التشخيص',
        'منع الطلاب من استخدام الحواسيب',
      ],
      correctIndex: 0,
      explanation: 'المفاهيم العلمية تتحول لاختراعات وتقنيات طبية وصناعية تخدم البشرية.',
    },
    {
      q: `إذا أردنا التحقق من صحة استنتاج متعلق بـ "${lesson}"، ما الخطوة الأولى؟`,
      choices: [
        'جمع البيانات وتحليلها بموضوعية',
        'إصدار حكم مسبق قبل التجربة',
        'تجاهل الأدلة المناقضة',
        'الاعتماد على الشائعات غير الموثقة',
      ],
      correctIndex: 0,
      explanation: 'المنهج العلمي السليم يبدأ بجمع البيانات والملاحظة المنظمة قبل استخلاص النتائج.',
    },
  ];

  const questions = [];
  for (let i = 0; i < questionsCount; i++) {
    const template = pool[i % pool.length];
    questions.push({
      question: `سؤال ${i + 1}: ${template.q}`,
      choices: template.choices,
      correctIndex: template.correctIndex,
      explanation: template.explanation,
    });
  }

  return {
    title: lesson,
    grade,
    difficulty,
    summary,
    keyPoints,
    flashcards,
    questions,
  };
}
