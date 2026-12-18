(function(){
// بيانات تجريبية بالكامل — لا تمثل أي عميل حقيقي.
// كل الأرقام مولّدة لعرض قدرات النظام فقط.


const org = {
    name: 'أكاديمية النيل للتعليم والتدريب',
    short: 'النيل',
    period: 'ديسمبر 2026',
    branches: 3,
    users: 86,
};

const ceoKpis = [
    { label: 'إيرادات ديسمبر', value: '1,845,000 ج.م', note: 'أعلى 12% من نوفمبر', tone: 'ok' },
    { label: 'متدربون مسجلون', value: '601', note: 'زاد 38 هذا الشهر', tone: 'ok' },
    { label: 'عملاء محتملون', value: '400', note: '236 مؤهل منهم' },
    { label: 'نسبة التحصيل', value: '78%', note: 'متأخرات 48,500 ج.م', tone: 'warn' },
    { label: 'إشغال القاعات', value: '84%', note: '13 قاعة في 3 فروع' },
    { label: 'رضا المتدربين', value: '4.6 من 5', note: 'من 214 تقييمًا', tone: 'ok' },
    { label: 'معدل إتمام البرامج', value: '91%', note: 'أعلى 3 نقاط من الربع السابق', tone: 'ok' },
    { label: 'صفقات مغلقة', value: '47', note: 'بقيمة 612,000 ج.م', tone: 'ok' },
];

const revenueByMonth = [
    { x: 1, label: 'يوليو', value: 1210, valueLabel: '1,210' },
    { x: 2, label: 'أغسطس', value: 1320, valueLabel: '1,320' },
    { x: 3, label: 'سبتمبر', value: 1450, valueLabel: '1,450' },
    { x: 4, label: 'أكتوبر', value: 1380, valueLabel: '1,380' },
    { x: 5, label: 'نوفمبر', value: 1650, valueLabel: '1,650' },
    { x: 6, label: 'ديسمبر', value: 1845, valueLabel: '1,845' },
];

const revenueByDept = [
    { label: 'الأكاديمي', value: 720, valueLabel: '720 ألف', note: '39%' },
    { label: 'تدريب الشركات', value: 540, valueLabel: '540 ألف', note: '29%' },
    { label: 'المبيعات', value: 385, valueLabel: '385 ألف', note: '21%' },
    { label: 'الاختبارات', value: 200, valueLabel: '200 ألف', note: '11%' },
];

const funnel = [
    { stage: 'عملاء محتملون', count: 400 },
    { stage: 'مؤهلون', count: 236 },
    { stage: 'عرض سعر', count: 148 },
    { stage: 'مسجلون', count: 47 },
];

const ceoAlerts = [
    { title: '3 فواتير متأخرة', detail: '48,500 ج.م متأخر أكثر من 30 يومًا — المالية', tone: 'warn' },
    { title: '12 عميلًا محتملًا بلا متابعة', detail: 'آخر تواصل منذ أكثر من 5 أيام — المبيعات', tone: 'warn' },
    { title: 'شكويان جودة مفتوحتان', detail: 'أحدهما بسبب تأخر بدء جلسة — الأكاديمي', tone: 'note' },
    { title: 'دفعة المحاسبة 8 بإشغال 62%', detail: 'مقترح: دمجها مع الدفعة القادمة — الأكاديمي والتسويق', tone: 'note' },
];

const integrationChain = [
    { dept: 'التسويق', item: 'حملة جابت 118 عميلًا محتملًا' },
    { dept: 'المبيعات', item: '14 منهم تحولوا لصفقات' },
    { dept: 'الأكاديمي', item: 'تسجيل تلقائي في دفعة نوفمبر' },
    { dept: 'الطلاب', item: 'حضور ودرجات في نفس الملف' },
    { dept: 'المالية', item: 'فاتورة ودفعة على نفس الصفقة' },
    { dept: 'الجودة', item: 'تقييم المتدرب يعود للتقارير' },
];

const pipeline = [
    { client: 'شركة دلتا للأغذية', program: 'تدريب مبيعات — 40 موظفًا', value: '96,000', stage: 'تفاوض', owner: 'محمود فوزي', last: 'اليوم' },
    { client: 'مجموعة النور القابضة', program: 'دبلوم إدارة المشروعات', value: '84,000', stage: 'عرض سعر', owner: 'دينا صبري', last: 'أمس' },
    { client: 'مستشفى الشفاء التخصصي', program: 'السلامة والصحة المهنية', value: '63,500', stage: 'مغلق — فاز', owner: 'محمود فوزي', last: '10 ديسمبر' },
    { client: 'سمارت لوجستيك', program: 'دبلوم الموارد البشرية', value: '42,000', stage: 'تفاوض', owner: 'دينا صبري', last: 'منذ 6 أيام' },
    { client: 'مصنع الأمل للبلاستيك', program: 'تحليل البيانات — 12 موظفًا', value: '38,900', stage: 'عرض سعر', owner: 'أحمد سمير', last: 'منذ 3 أيام' },
    { client: 'شركة رؤية للاستشارات', program: 'دبلوم المحاسبة المالية', value: '24,000', stage: 'مؤهل', owner: 'أحمد سمير', last: 'منذ 8 أيام' },
    { client: 'اتصالات الشرق', program: 'برنامج خدمة العملاء', value: '18,500', stage: 'مغلق — فاز', owner: 'دينا صبري', last: '9 ديسمبر' },
    { client: 'مدارس المستقبل الدولية', program: 'تطوير مواقع الويب — 20 معلمًا', value: '52,000', stage: 'مؤهل', owner: 'محمود فوزي', last: 'أمس' },
];

const salesKpis = [
    { label: 'صفقات مغلقة', value: '47', note: 'ديسمبر 2026', tone: 'ok' },
    { label: 'قيمة الصفقات', value: '612,000 ج.م', tone: 'ok' },
    { label: 'متوسط الصفقة', value: '13,021 ج.م' },
    { label: 'معدل التحويل', value: '19.9%', note: 'من المؤهلين', tone: 'ok' },
];

const repsPerformance = [
    { label: 'محمود فوزي', value: 214, valueLabel: '214 ألف', note: '19 صفقة' },
    { label: 'دينا صبري', value: 186, valueLabel: '186 ألف', note: '15 صفقة' },
    { label: 'أحمد سمير', value: 142, valueLabel: '142 ألف', note: '9 صفقات' },
    { label: 'ياسمين فتحي', value: 70, valueLabel: '70 ألف', note: '4 صفقات' },
];

const accounts = [
    { name: 'شركة دلتا للأغذية', type: 'شركة', contact: 'أ. طارق الجندي — مدير التدريب', since: '2023', programs: 4, value: '312,000', health: 'قوي' },
    { name: 'مستشفى الشفاء التخصصي', type: 'شركة', contact: 'د. هالة رفعت — الموارد البشرية', since: '2024', programs: 3, value: '198,500', health: 'قوي' },
    { name: 'اتصالات الشرق', type: 'شركة', contact: 'م. عمرو عادل — تطوير القدرات', since: '2025', programs: 2, value: '96,000', health: 'متابعة' },
    { name: 'سمارت لوجستيك', type: 'شركة', contact: 'أ. إيمان سعيد — المشتريات', since: '2025', programs: 1, value: '42,000', health: 'متابعة' },
    { name: 'م. حسام الدين عبد الفتاح', type: 'فرد', contact: 'تسجيل شخصي', since: '2026', programs: 2, value: '21,000', health: 'قوي' },
    { name: 'أ. نورهان مصطفى', type: 'فرد', contact: 'تسجيل شخصي', since: '2026', programs: 1, value: '8,500', health: 'قوي' },
];

const crmTimeline = [
    { when: 'اليوم 10:20 ص', what: 'مكالمة مع أ. طارق الجندي — طلب عرضًا لدفعة ثانية من تدريب المبيعات', who: 'محمود فوزي' },
    { when: 'أمس 04:05 م', what: 'إرسال عرض سعر 96,000 ج.م لـ 40 موظفًا، صالح حتى 20 ديسمبر', who: 'محمود فوزي' },
    { when: '10 ديسمبر', what: 'زيارة موقع لمقر الشركة وحضور جلسة تعريفية', who: 'دينا صبري' },
    { when: '3 ديسمبر', what: 'عميل محتمل من حملة لينكدإن — سجل في نموذج طلب عرض', who: 'التسويق' },
    { when: 'يناير 2026', what: 'إتمام دفعة سابقة (32 متدربًا) بتقييم 4.7 من 5', who: 'الأكاديمي والجودة' },
];

const campaigns = [
    { name: 'دبلوم إدارة المشروعات', channel: 'إعلانات فيسبوك', spend: '24,500', leads: 118, cpl: '208', conv: '14%' },
    { name: 'دبلوم الموارد البشرية', channel: 'بحث جوجل', spend: '12,000', leads: 54, cpl: '222', conv: '11%' },
    { name: 'المحاسبة المالية', channel: 'لينكدإن', spend: '18,000', leads: 46, cpl: '391', conv: '9%' },
    { name: 'التسويق الرقمي', channel: 'تيك توك', spend: '9,500', leads: 88, cpl: '108', conv: '6%' },
    { name: 'قاعدة الخريجين', channel: 'واتساب مباشر', spend: '4,000', leads: 63, cpl: '63', conv: '21%' },
    { name: 'نشرة الخريجين', channel: 'بريد إلكتروني', spend: '1,200', leads: 31, cpl: '39', conv: '16%' },
];

const marketingKpis = [
    { label: 'إنفاق الشهر', value: '69,200 ج.م' },
    { label: 'عملاء محتملون', value: '400', note: 'من 6 حملات', tone: 'ok' },
    { label: 'تكلفة العميل المحتمل', value: '173 ج.م', note: 'أقل 9% من نوفمبر', tone: 'ok' },
    { label: 'أفضل قناة', value: 'واتساب مباشر', note: 'تحويل 21%', tone: 'ok' },
];

const leadsByChannel = [
    { label: 'فيسبوك', value: 118, valueLabel: '118', note: '30%' },
    { label: 'تيك توك', value: 88, valueLabel: '88', note: '22%' },
    { label: 'واتساب', value: 63, valueLabel: '63', note: '16%' },
    { label: 'جوجل', value: 54, valueLabel: '54', note: '14%' },
    { label: 'لينكدإن', value: 46, valueLabel: '46', note: '12%' },
    { label: 'بريد', value: 31, valueLabel: '31', note: '8%' },
];

const programs = [
    { name: 'دبلوم إدارة المشروعات', trainer: 'م. أحمد الشريف', cohort: 'الدفعة 14', sessions: '24 من 32', progress: 75, students: 128, branch: 'المعادي' },
    { name: 'دبلوم المحاسبة المالية', trainer: 'أ. منى عبد الرحمن', cohort: 'الدفعة 8', sessions: '30 من 36', progress: 83, students: 96, branch: 'المعادي' },
    { name: 'دبلوم التسويق الرقمي', trainer: 'أ. ياسمين فتحي', cohort: 'الدفعة 6', sessions: '16 من 20', progress: 80, students: 88, branch: 'سموحة' },
    { name: 'دبلوم الموارد البشرية', trainer: 'أ. سارة منصور', cohort: 'الدفعة 11', sessions: '12 من 20', progress: 60, students: 74, branch: 'الدقي' },
    { name: 'برنامج تطوير مواقع الويب', trainer: 'م. كريم فؤاد', cohort: 'الدفعة 5', sessions: '18 من 24', progress: 75, students: 64, branch: 'الدقي' },
    { name: 'برنامج تحليل البيانات', trainer: 'د. طارق زكي', cohort: 'الدفعة 3', sessions: '20 من 28', progress: 71, students: 58, branch: 'المعادي' },
    { name: 'السلامة والصحة المهنية', trainer: 'م. عمرو سليم', cohort: 'الدفعة 9', sessions: '22 من 22', progress: 100, students: 52, branch: 'سموحة' },
    { name: 'دبلوم التصميم الجرافيكي', trainer: 'أ. نهى رفعت', cohort: 'الدفعة 4', sessions: '10 من 24', progress: 42, students: 41, branch: 'الدقي' },
];

const todaySessions = [
    { time: '10:00 ص — 12:00 م', program: 'دبلوم إدارة المشروعات — الدفعة 14', room: 'قاعة A · المعادي', trainer: 'م. أحمد الشريف' },
    { time: '12:30 م — 02:30 م', program: 'دبلوم المحاسبة المالية — الدفعة 8', room: 'قاعة B · المعادي', trainer: 'أ. منى عبد الرحمن' },
    { time: '04:00 م — 06:00 م', program: 'تطوير مواقع الويب — الدفعة 5', room: 'لاب 2 · الدقي', trainer: 'م. كريم فؤاد' },
    { time: '06:30 م — 08:30 م', program: 'التسويق الرقمي — الدفعة 6', room: 'قاعة C · سموحة', trainer: 'أ. ياسمين فتحي' },
];

const academicKpis = [
    { label: 'برامج نشطة', value: '8', note: '3 فروع' },
    { label: 'متدربون مسجلون', value: '601', tone: 'ok' },
    { label: 'جلسات هذا الأسبوع', value: '46' },
    { label: 'نسبة الإتمام', value: '91%', tone: 'ok' },
];

const students = [
    { code: 'NIL-1042', name: 'محمود سيد عبد الله', program: 'إدارة المشروعات', attendance: '96%', grade: '88', status: 'منتظم' },
    { code: 'NIL-1057', name: 'فاطمة إبراهيم حسن', program: 'المحاسبة المالية', attendance: '100%', grade: '94', status: 'منتظم' },
    { code: 'NIL-1063', name: 'كريم مصطفى كامل', program: 'تطوير مواقع الويب', attendance: '74%', grade: '71', status: 'متعثر' },
    { code: 'NIL-1071', name: 'نورهان عادل سليم', program: 'التسويق الرقمي', attendance: '98%', grade: '91', status: 'منتظم' },
    { code: 'NIL-1088', name: 'أحمد سمير فؤاد', program: 'تحليل البيانات', attendance: '88%', grade: '83', status: 'منتظم' },
    { code: 'NIL-1094', name: 'مي عبد العزيز', program: 'الموارد البشرية', attendance: '62%', grade: '58', status: 'متعثر' },
    { code: 'NIL-1102', name: 'يوسف شعبان', program: 'التصميم الجرافيكي', attendance: '91%', grade: '86', status: 'منتظم' },
    { code: 'NIL-1118', name: 'سلمى طارق', program: 'إدارة المشروعات', attendance: '100%', grade: '97', status: 'منتظم' },
    { code: 'NIL-1123', name: 'عمر خالد', program: 'السلامة والصحة المهنية', attendance: '93%', grade: '89', status: 'مكتمل' },
    { code: 'NIL-1131', name: 'هدير مجدي', program: 'المحاسبة المالية', attendance: '45%', grade: '—', status: 'منسحب' },
    { code: 'NIL-1140', name: 'إسراء عبد الحميد', program: 'التسويق الرقمي', attendance: '97%', grade: '92', status: 'منتظم' },
    { code: 'NIL-1152', name: 'مصطفى كامل', program: 'تطوير مواقع الويب', attendance: '81%', grade: '76', status: 'متعثر' },
];

const studentsKpis = [
    { label: 'مسجلون', value: '601' },
    { label: 'حضور الشهر', value: '91%', tone: 'ok' },
    { label: 'متعثرون', value: '3', note: 'حضور أقل من 80%', tone: 'warn' },
    { label: 'خريجون هذا الشهر', value: '52', tone: 'ok' },
];

const qualityKpis = [
    { label: 'رضا المتدربين', value: '4.6 من 5', tone: 'ok' },
    { label: 'تقييمات هذا الشهر', value: '214' },
    { label: 'شكاوى مفتوحة', value: '2', tone: 'warn' },
    { label: 'شكاوى مغلقة', value: '11', note: 'متوسط الإغلاق 1.8 يوم', tone: 'ok' },
];

const qualityScores = [
    { label: 'جودة المحتوى', value: 4.7, valueLabel: '4.7' },
    { label: 'أداء المدرب', value: 4.6, valueLabel: '4.6' },
    { label: 'خدمة العملاء', value: 4.5, valueLabel: '4.5' },
    { label: 'الالتزام بالمواعيد', value: 4.4, valueLabel: '4.4' },
    { label: 'القاعات والتجهيزات', value: 4.3, valueLabel: '4.3' },
];

const complaints = [
    { title: 'تأخر بدء جلسة في دفعة المحاسبة 8', dept: 'الأكاديمي', age: 'منذ 3 أيام', status: 'مفتوحة' },
    { title: 'صوت غير واضح في قاعة B بالدقي', dept: 'الإدارة', age: 'منذ يوم', status: 'مفتوحة' },
    { title: 'تأخير إصدار شهادة خريج', dept: 'الأكاديمي', age: 'أُغلقت 9 ديسمبر', status: 'مغلقة' },
];

const invoices = [
    { no: 'INV-2026-0431', client: 'شركة دلتا للأغذية', amount: '48,000', due: '05 ديسمبر', status: 'متأخرة' },
    { no: 'INV-2026-0438', client: 'مستشفى الشفاء التخصصي', amount: '63,500', due: '12 ديسمبر', status: 'مستحقة' },
    { no: 'INV-2026-0441', client: 'اتصالات الشرق', amount: '18,500', due: '01 ديسمبر', status: 'مدفوعة' },
    { no: 'INV-2026-0445', client: 'سمارت لوجستيك', amount: '42,000', due: '18 ديسمبر', status: 'مستحقة' },
    { no: 'INV-2026-0449', client: 'م. حسام الدين عبد الفتاح', amount: '8,500', due: '03 ديسمبر', status: 'مدفوعة' },
    { no: 'INV-2026-0452', client: 'مصنع الأمل للبلاستيك', amount: '38,900', due: '22 ديسمبر', status: 'مستحقة' },
    { no: 'INV-2026-0456', client: 'مدارس المستقبل الدولية', amount: '52,000', due: '28 ديسمبر', status: 'مستحقة' },
    { no: 'INV-2026-0459', client: 'شركة رؤية للاستشارات', amount: '24,000', due: '30 نوفمبر', status: 'متأخرة' },
];

const financeKpis = [
    { label: 'إيرادات ديسمبر', value: '1,845,000 ج.م', tone: 'ok' },
    { label: 'محصّل', value: '1,439,100 ج.م', note: '78% من الإيراد', tone: 'ok' },
    { label: 'مستحق', value: '357,400 ج.م', note: 'خلال 30 يومًا' },
    { label: 'متأخر', value: '48,500 ج.م', note: 'فاتورتان', tone: 'bad' },
];

const expenses = [
    { label: 'رواتب', share: 42 },
    { label: 'إيجار وقاعات', share: 18 },
    { label: 'مدربون', share: 15 },
    { label: 'تسويق', share: 15 },
    { label: 'تشغيل', share: 10 },
];

const hrKpis = [
    { label: 'موظفون', value: '86', note: '3 فروع' },
    { label: 'حضور اليوم', value: '94%', tone: 'ok' },
    { label: 'إجازات معلقة', value: '7', tone: 'warn' },
    { label: 'وظائف مفتوحة', value: '4' },
];

const staff = [
    { name: 'أ. منى عبد الرحمن', role: 'مدربة محاسبة', dept: 'الأكاديمي', branch: 'المعادي', type: 'دوام كامل', attendance: '100%' },
    { name: 'م. أحمد الشريف', role: 'مدرب إدارة مشروعات', dept: 'الأكاديمي', branch: 'الدقي', type: 'دوام كامل', attendance: '96%' },
    { name: 'أ. سارة منصور', role: 'أخصائية موارد بشرية', dept: 'الموارد البشرية', branch: 'المعادي', type: 'دوام كامل', attendance: '98%' },
    { name: 'أ. ياسمين فتحي', role: 'مدربة تسويق', dept: 'الأكاديمي', branch: 'سموحة', type: 'دوام جزئي', attendance: '92%' },
    { name: 'أ. محمود فوزي', role: 'مسؤول مبيعات', dept: 'المبيعات', branch: 'المعادي', type: 'دوام كامل', attendance: '100%' },
    { name: 'أ. دينا صبري', role: 'منسقة أكاديمية', dept: 'الأكاديمي', branch: 'الدقي', type: 'دوام كامل', attendance: '95%' },
    { name: 'م. عمرو سليم', role: 'مدرب سلامة', dept: 'الأكاديمي', branch: 'سموحة', type: 'دوام جزئي', attendance: '88%' },
    { name: 'أ. هشام نبيل', role: 'محاسب', dept: 'المالية', branch: 'المعادي', type: 'دوام كامل', attendance: '100%' },
];

const hrRequests = [
    { title: 'إجازة سنوية — 4 أيام', who: 'أ. دينا صبري', status: 'بانتظار المدير' },
    { title: 'سلفة على الراتب', who: 'أ. محمود فوزي', status: 'بانتظار المالية' },
    { title: 'ترقية إلى منسق أول', who: 'أ. سارة منصور', status: 'بانتظار الإدارة' },
    { title: 'استقالة — إخطار شهر', who: 'م. عمرو سليم', status: 'قيد الإجراء' },
];

const branchTable = [
    { name: 'المعادي', rooms: 6, staff: 34, occupancy: '88%', programs: 4 },
    { name: 'الدقي', rooms: 4, staff: 26, occupancy: '81%', programs: 3 },
    { name: 'سموحة', rooms: 3, staff: 18, occupancy: '76%', programs: 2 },
];

const roles = [
    { name: 'مدير عام', users: 1, scope: 'كل الفروع وكل الأقسام' },
    { name: 'مدير فرع', users: 3, scope: 'فرعه فقط — تقارير وتشغيل' },
    { name: 'أخصائي مبيعات', users: 6, scope: 'العملاء والصفقات المسندة إليه' },
    { name: 'منسق أكاديمي', users: 5, scope: 'البرامج والدفعات والحضور' },
    { name: 'محاسب', users: 3, scope: 'الفواتير والمدفوعات' },
    { name: 'مدرب', users: 22, scope: 'دفعاته وطلابه فقط' },
];

const approvals = [
    { title: 'طلب شراء — أجهزة لاب 2', who: 'الإدارة · الدقي', value: '84,000', status: 'بانتظار المدير المالي' },
    { title: 'صلاحية مدير فرع — سموحة', who: 'الموارد البشرية', value: '—', status: 'بانتظار المدير العام' },
    { title: 'خصم 10% لصفقة دلتا', who: 'المبيعات', value: '9,600', status: 'بانتظار مدير المبيعات' },
];

window.DATA = {org, ceoKpis, revenueByMonth, revenueByDept, funnel, ceoAlerts, integrationChain, pipeline, salesKpis, repsPerformance, accounts, crmTimeline, campaigns, marketingKpis, leadsByChannel, programs, todaySessions, academicKpis, students, studentsKpis, qualityKpis, qualityScores, complaints, invoices, financeKpis, expenses, hrKpis, staff, hrRequests, branchTable, roles, approvals};
})();
