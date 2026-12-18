/* مساعد موقع م. هاني بكر — chat widget (self-contained, no backend) */
(function(){
var PROGRAMS=[{"id": "clinic", "trialDays": 7, "name": "مساعد العيادة الذكي", "name_en": "Smart Clinic Assistant", "desc": "شات بيرد على عملاء العيادة بالمصري: يحجز ويأكد ويذكّر، يتابع العميل اللي سكت، ويطلب تقييم بعد الزيارة — مع لوحة للمالك وتقرير يومي.", "desc_en": "A chat assistant that answers a clinic’s customers in Egyptian Arabic: it books and confirms, sends reminders, follows up when a customer goes quiet and asks for a review after the visit, with an owner dashboard and a daily report.", "usd": null, "egp": null, "keys": ["استقبال العيادة", "الذكي", "العيادة", "شات العيادة", "للعيادات", "مساعد", "مساعد العيادة", "مساعد العيادة الذكي"]}, {"id": "assistant", "trialDays": 7, "name": "المساعد الذكي للبزنس", "name_en": "Smart Assistant for Business", "desc": "نفس المساعد الذكي، بس لسبع أنواع بزنس: عيادة أسنان، عيادة جلدية وتجميل، صالون وكوافير، مطعم، جيم، مركز تعليمي، ورشة صيانة — اختار النوع وجرّبه في نفس الدقيقة. تجربة 7 أيام.", "desc_en": "The same assistant for seven kinds of business - dental clinic, dermatology and beauty clinic, salon and barber, restaurant, gym, learning centre and repair workshop. Pick the type and try it in the same minute, with a 7-day trial.", "usd": null, "egp": null, "keys": ["assistant", "الأنشطة", "الذكي", "المساعد", "المساعد الذكي للبزنس", "بوت للبزنس", "رد على العملاء", "للبزنس", "مساعد", "مساعد ذكي"]}, {"id": "taqsit", "trialDays": 7, "name": "نظام تقسيط الموبايلات", "name_en": "Phone Instalments", "desc": "عملاء وأجهزة بعقد تقسيط وجدول أقساط وتحصيل ومتأخرات وتقارير — تجربة 7 أيام مجانًا من غير كود، ومعاه تطبيق قفل أجهزة التقسيط على أندرويد.", "desc_en": "Customers, devices, instalment contracts, a generated payment schedule, collection, arrears and reports - a 7-day free trial with no code, plus an Android device-lock app for financed phones.", "usd": null, "egp": null, "keys": ["installments", "أقساط", "اقساط", "الموبايلات", "تقسيط", "لمحلات", "نظام", "نظام تقسيط الموبايلات"]}, {"id": "smart", "trialDays": 14, "name": "نظام إدارة المبيعات والمشتريات والمخزون + النظام الذكي", "name_en": "Sales, Purchasing & Stock + Smart Layer", "desc": "مبيعات ومرتجعات، ومشتريات وموردين، ومخزون وأرصدة في نظام واحد — ومعاه نظام ذكي بيرصد الحركة ويطلع تنبيهات وتحليلات.", "desc_en": "Sales and returns, purchasing and suppliers, stock and balances in one system, with a smart layer that watches the movement and raises alerts and analytics.", "usd": 150, "egp": null, "keys": ["sales", "إدارة", "الذكي", "المبيعات", "النظام", "تنبؤ", "للمحلات", "مبيعات", "مشتريات", "نظام", "نظام إدارة المبيعات والمشتريات والمخزون + النظام الذكي", "والشركات", "والمخزون", "والمشتريات"]}, {"id": "alum", "trialDays": 7, "name": "ورشة الألومنيوم والمطابخ", "name_en": "Aluminium & Kitchen Workshop", "desc": "أوامر تشغيل ومقاسات وتكاليف ومخزون ومراحل ومقايسات — للورش اللي بتشتغل ألومنيوم ومطابخ.", "desc_en": "Work orders, measurements, costing, stock, production stages and quotations for workshops that cut aluminium and kitchens.", "usd": 75, "egp": 5000, "keys": ["aluminium", "ألومنيوم", "الألومنيوم", "الومنيوم", "لورش", "مطابخ", "والمطابخ", "ورشة", "ورشة الألومنيوم والمطابخ"]}, {"id": "moqawalat", "trialDays": 7, "name": "برنامج المقاولات", "name_en": "Contracting", "desc": "مشاريع وبنود أعمال وحصر كميات ومستخلصات وأوامر تغيير وخامات وعمالة وخزنة — بدون إنترنت.", "desc_en": "Projects, work items, quantity surveys, payment certificates, change orders, materials, labour and cash — offline.", "usd": 150, "egp": 25000, "keys": ["contracting", "المقاولات", "برنامج", "برنامج المقاولات", "لشركات", "مستخلصات", "مقاولات"]}, {"id": "einvoice", "trialDays": 7, "name": "الفاتورة الإلكترونية", "name_en": "E-Invoicing", "desc": "فاتورة بضريبة 14% على كل سطر، طباعة A4، إشعارات دائن، ومستند JSON بصيغة مصلحة الضرائب المصرية، وتقارير مبيعات وضريبة وكشف حساب.", "desc_en": "Invoices with 14% VAT on every line, A4 printing, credit notes, an Egyptian Tax Authority JSON document, plus sales, tax and statement reports.", "usd": 100, "egp": 3500, "keys": ["e-invoice", "eta", "الإلكترونية", "الفاتورة", "الفاتورة الإلكترونية", "ضرايب", "فاتورة إلكترونية", "للمحلات", "والشركات"]}, {"id": "voice-invoice", "trialDays": 7, "name": "الفاتورة بالصوت", "name_en": "Voice Invoicing", "desc": "بتتكلم بالمصري والبرنامج يفهم الأصناف والكميات، يطلع الفاتورة، ويخصم من المخزن — وشغال أوفلاين.", "desc_en": "You speak in Egyptian Arabic, the app picks up the items and quantities, issues the invoice and deducts from stock — offline.", "usd": 75, "egp": null, "keys": ["voice invoice", "الفاتورة", "الفاتورة بالصوت", "بالصوت", "فاتورة بالصوت", "للمحلات", "والكافيهات"]}, {"id": "kasir", "trialDays": 7, "name": "كاشير ومخزن", "name_en": "Cashier & Stock", "desc": "برنامج بيع ومخزن للمحلات: باركود، فاتورة، تقارير — على الموبايل أو الكمبيوتر وبدون إنترنت.", "desc_en": "Sales and stock for small shops: barcode, invoice, reports — on phone or PC, with no internet.", "usd": 100, "egp": 3000, "keys": ["cashier", "pos", "الصغيرة", "بيع", "فواتير", "كاشير", "كاشير ومخزن", "للمحلات", "نقطة بيع", "ومخزن"]}, {"id": "eyada", "trialDays": 7, "name": "برنامج العيادة", "name_en": "Clinic", "desc": "حجز مواعيد وتذكير على واتساب وملف مريض وروشتة وفواتير وتقارير — على الموبايل أو الكمبيوتر.", "desc_en": "Appointments, WhatsApp reminders, patient file, prescriptions, invoices and reports — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["clinic", "العيادة", "برنامج", "برنامج العيادة", "عيادات", "عيادة", "للعيادات"]}, {"id": "gym", "trialDays": 7, "name": "برنامج الجيم", "name_en": "Gym", "desc": "أعضاء واشتراكات وتجديد، وتنبيه قبل الانتهاء وللمتأخرين، وحضور ومدفوعات وتقارير، وواتساب لكل عضو.", "desc_en": "Members and subscriptions, renewals, reminders before expiry and for late payers, attendance, payments, reports, and a WhatsApp message per member.", "usd": 75, "egp": 3500, "keys": ["gym", "الجيم", "برنامج", "برنامج الجيم", "جيم", "جيمانيزيوم", "للجيمات", "نادي رياضي"]}, {"id": "santer", "trialDays": 7, "name": "برنامج السنتر التعليمي", "name_en": "Tutoring Centre", "desc": "طلبة ومجموعات، واشتراكات ومتأخرات، وحضور ودرجات، وواتساب لولي الأمر، وتقارير.", "desc_en": "Students and groups, subscriptions and arrears, attendance and grades, WhatsApp to parents, and reports.", "usd": 75, "egp": 3500, "keys": ["التعليمي", "التعليمية", "السنتر", "برنامج", "برنامج السنتر التعليمي", "دروس", "سنتر", "كورسات للطلبة", "للسناتر", "مركز تعليمي"]}, {"id": "pharmacy", "trialDays": 7, "name": "برنامج الصيدلية", "name_en": "Pharmacy", "desc": "أصناف وباركود وصلاحية، بيع سريع وفاتورة، بدائل، وتنبيهات انتهاء ونواقص، ومشتريات ومرتجعات وتقارير.", "desc_en": "Items and barcodes, expiry dates, fast sales and invoices, substitutes, expiry and low-stock alerts, purchases, returns and reports.", "usd": 75, "egp": 3500, "keys": ["pharmacy", "أدوية", "الصيدلية", "برنامج", "برنامج الصيدلية", "صيدليات", "صيدلية", "للصيدليات"]}, {"id": "hadana", "trialDays": 7, "name": "برنامج الحضانة", "name_en": "Nursery", "desc": "أطفال ومجموعات، حضور وانصراف، اشتراكات وتحصيل وتذكير واتساب، مصاريف، وتقارير ونسخة احتياطية.", "desc_en": "Children and groups, check-in and check-out, subscriptions and collection, WhatsApp reminders, expenses, reports and backup.", "usd": 75, "egp": 3500, "keys": ["nursery", "أطفال", "الحضانة", "برنامج", "برنامج الحضانة", "حضانة", "للحضانات"]}, {"id": "warsha", "trialDays": 7, "name": "برنامج الورشة", "name_en": "Repair Workshop", "desc": "فاتورة قطع غيار ومصنعية، حساب لكل عميل، مخزن وتقارير — على الموبايل أو الكمبيوتر.", "desc_en": "Spare-parts and labour invoices, an account for each customer, stock and reports — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["workshop", "الغيار", "الورشة", "برنامج", "برنامج الورشة", "تصليح", "للورش", "ورش", "ورشة", "وقطع"]}, {"id": "resto", "trialDays": 7, "name": "برنامج المطعم/الكافيه", "name_en": "Restaurant & Cafe", "desc": "طاولات فاضي/مشغول، طلب على الطاولة أو سفري، منيو وحساب وفاتورة — على الموبايل أو الكمبيوتر.", "desc_en": "Free or busy tables, dine-in or takeaway orders, menu, bill and invoice — on phone or PC.", "usd": 75, "egp": 4000, "keys": ["cafe", "restaurant", "الكافيه", "المطعم", "برنامج", "برنامج المطعم/الكافيه", "كافي", "كافيه", "للمطاعم", "مطعم", "والكافيهات"]}, {"id": "laundry", "trialDays": 7, "name": "برنامج المغسلة", "name_en": "Laundry", "desc": "أوردرات بالقطعة أو الكيلو، حالات من الاستلام للتسليم، ورسالة واتساب للعميل — على الموبايل أو الكمبيوتر.", "desc_en": "Orders by piece or by kilo, status from collection to delivery, and a WhatsApp message for the customer — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["laundry", "المغسلة", "برنامج", "برنامج المغسلة", "غسيل", "للمغاسل", "مغسلة"]}, {"id": "aqar", "trialDays": 7, "name": "برنامج مكتب العقارات", "name_en": "Real-Estate Office", "desc": "وحدات بيع وإيجار، عملاء وطلبات ومطابقة، معاينات وصفقات وعمولة — على الموبايل أو الكمبيوتر.", "desc_en": "Units for sale and rent, clients and requests, matching, viewings, deals and commission — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["real estate", "العقارات", "برنامج", "برنامج مكتب العقارات", "شقق", "عقار", "عقارات", "لمكاتب", "مكتب"]}, {"id": "asnan", "trialDays": 7, "name": "برنامج عيادة الأسنان", "name_en": "Dental Clinic", "desc": "مواعيد وتذكير واتساب، ملف مريض وخريطة أسنان وجلسات ومدفوعات — على الموبايل أو الكمبيوتر.", "desc_en": "Appointments and WhatsApp reminders, patient file, dental chart, sessions and payments — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["dental", "dentist", "أسنان", "اسنان", "الأسنان", "برنامج", "برنامج عيادة الأسنان", "ضروس", "عيادة", "لعيادات"]}, {"id": "hospital", "trialDays": 7, "name": "برنامج المستشفيات", "name_en": "Hospital", "desc": "أقسام وأسرّة وحالة كل سرير، دخول وخروج المريض وملف طبي، الأطباء والتمريض والنوبتجيات، حجز غرف العمليات، صيدلية ومخزون أدوية، وفواتير وتقارير إشغال وإيرادات.", "desc_en": "Departments and beds with the state of each bed, admission and discharge with a medical file, doctors, nursing and shifts, operating-theatre booking, pharmacy and drug stock, invoices, occupancy and revenue reports.", "usd": 75, "egp": 12000, "keys": ["الطبية", "المستشفيات", "برنامج", "برنامج المستشفيات", "للمستشفيات", "والمراكز"]}, {"id": "lab", "trialDays": 7, "name": "برنامج معمل التحاليل", "name_en": "Medical Lab", "desc": "استقبال المريض وطلب التحاليل، كتالوج بأسعار وأنواع عينات، إدخال النتائج ومقارنتها بالمعدل الطبيعي، طباعة تقرير النتيجة وتسليمه، وحساب المدفوع والمتبقي.", "desc_en": "Patient reception and test orders, a price list with sample types, result entry compared with the normal range, printed result reports, and paid and remaining amounts.", "usd": 75, "egp": 7000, "keys": ["التحاليل", "برنامج", "برنامج معمل التحاليل", "لمعامل", "معمل"]}, {"id": "mobile", "trialDays": 7, "name": "برنامج محل الموبايلات", "name_en": "Mobile Phone Shop", "desc": "مخزن أجهزة بالـIMEI، بيع وتقسيط وضمان، تذاكر صيانة ومديونيات — على الموبايل أو الكمبيوتر.", "desc_en": "Devices in stock by IMEI, sales, instalments and warranty, repair tickets and customer debts — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["mobile shop", "الموبايلات", "برنامج", "برنامج محل الموبايلات", "تليفونات", "لمحلات", "موبايل", "موبايلات"]}, {"id": "hardware", "trialDays": 7, "name": "برنامج محل الحدايد", "name_en": "Hardware Store", "desc": "فواتير بيع ومشتريات وأصناف، ومديونية العملاء والمقاولين جانب مستحق الموردين — على الموبايل أو الكمبيوتر.", "desc_en": "Sales and purchase invoices, items, customer and contractor debts alongside what is owed to suppliers — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["hardware", "أدوات", "الحدايد", "الصحية", "برنامج", "برنامج محل الحدايد", "حدايد", "حديد", "لمحلات", "والأدوات"]}, {"id": "optics", "trialDays": 7, "name": "برنامج محل النظارات", "name_en": "Optics Shop", "desc": "قياسات النظر ووصفة الطبيب، إطارات وعدسات، وطلبات من الاستلام للتسليم — مع المدفوعات والتقارير.", "desc_en": "Eye measurements and prescriptions, frames and lenses, orders from collection to delivery, with payments and reports.", "usd": 75, "egp": 3500, "keys": ["optics", "النظارات", "برنامج", "برنامج محل النظارات", "بصريات", "لمحلات", "نظارات"]}, {"id": "smarket", "trialDays": 7, "name": "برنامج السوبر ماركت", "name_en": "Supermarket", "desc": "كاشير بباركود وسلة وخصم وطرق دفع، ومخزن بينقص لوحده مع كل بيعة — بدون إنترنت.", "desc_en": "Barcode cashier with cart, discounts and payment methods, and stock that drops by itself with every sale — offline.", "usd": 75, "egp": 3500, "keys": ["supermarket", "السوبر", "برنامج", "برنامج السوبر ماركت", "بقالة", "سوبر ماركت", "للسوبر", "ماركت", "والبقالة"]}, {"id": "clothing", "trialDays": 7, "name": "برنامج محل الملابس", "name_en": "Clothing Shop", "desc": "بيع بالمقاس واللون، ومخزن بالقطع بيقلّ مع كل قطعة بتتباع — على الموبايل والكمبيوتر.", "desc_en": "Sales by size and colour, and stock in pieces that drops with every item sold — on phone and PC.", "usd": 75, "egp": 3500, "keys": ["clothing", "الملابس", "برنامج", "برنامج محل الملابس", "لبس", "لمحلات", "ملابس"]}, {"id": "maktaba", "trialDays": 7, "name": "برنامج المكتبة", "name_en": "Stationery Shop", "desc": "بيع سريع بالباركود، أقسام (كتب، كراسات، أقلام)، وبيع نقدي أو آجل على المدارس مع طباعة الفواتير.", "desc_en": "Fast barcode sales, sections (books, notebooks, pens), cash or credit sales to schools, with printed invoices.", "usd": 75, "egp": 3500, "keys": ["stationery", "أدوات مدرسية", "المدرسية", "المكتبة", "برنامج", "برنامج المكتبة", "للمكتبات", "مكتبة", "والأدوات"]}, {"id": "pitch", "trialDays": 7, "name": "برنامج حجز الملاعب", "name_en": "Football Pitch Booking", "desc": "حجوزات بالساعة على تقويم أسبوعي، وحساب المحصل والمتبقي لكل يوم — على الموبايل.", "desc_en": "Hourly bookings on a weekly calendar, with what was collected and what is still owed for each day — on the phone.", "usd": 75, "egp": 3500, "keys": ["football pitch", "الكورة", "الملاعب", "برنامج", "برنامج حجز الملاعب", "حجز ملعب", "لملاعب", "ملاعب", "ملعب"]}, {"id": "siyana", "trialDays": 7, "name": "برنامج مركز الصيانة", "name_en": "Maintenance Centre", "desc": "تذاكر صيانة من الاستلام للتسليم، ومواعيد زيارات، ومخزن قطع — مع التحصيل والمتبقي على العملاء.", "desc_en": "Repair tickets from drop-off to delivery, visit dates, a parts store, with collection and what is left on each customer.", "usd": 75, "egp": 3500, "keys": ["maintenance", "الصيانة", "برنامج", "برنامج مركز الصيانة", "صيانة", "لمراكز", "مركز", "مركز صيانة"]}, {"id": "travel", "trialDays": 7, "name": "برنامج مكتب السفريات", "name_en": "Travel & Visa Office", "desc": "طلبات تأشيرات وتذاكر وعمرة، مستندات ومدفوعات، ومتبقي على العملاء — على الموبايل أو الكمبيوتر.", "desc_en": "Visa, ticket and Umrah requests, documents and payments, and what each customer still owes — on phone or PC.", "usd": 75, "egp": 3500, "keys": ["travel", "السفريات", "برنامج", "برنامج مكتب السفريات", "تأشيرات", "سفريات", "فيزا", "لمكاتب", "مكتب"]}, {"id": "bosma", "trialDays": 7, "name": "نظام الحضور والانصراف بالـQR — بصمة الموبايل", "name_en": "QR Attendance", "desc": "الموظف يصوّر كود QR معلّق على الباب من موبايله أو يكتب رقمه، أول دوسة حضور والتانية انصراف بالساعة والدقيقة، والسجل والتقارير في شيت واحد، من غير أي جهاز بصمة ولا تركيب.", "desc_en": "The employee scans a QR code on the door with a phone, or types a number. First tap is check-in, second is check-out, to the minute. Records and reports sit in one sheet, with no fingerprint machine to install.", "usd": 100, "egp": 5000, "keys": ["attendance", "qr", "الحضور", "الموبايل", "بالـQR", "بصمة", "حضور وانصراف", "للحضور", "نظام", "نظام الحضور والانصراف بالـQR — بصمة الموبايل", "والانصراف"]}, {"id": "erp", "trialDays": 7, "name": "نظام ERP متكامل", "name_en": "ERP Suite", "desc": "12 قسم في نظام واحد: مشتريات ومبيعات ومخزون وخزائن وعملاء وشحن وموظفين وتقارير وفواتير وصلاحيات — Web App أونلاين.", "desc_en": "12 sections in one system: purchasing, sales, stock, cash boxes, customers, shipping, staff, reports, invoices and permissions — an online web app.", "usd": 75, "egp": 35000, "keys": ["erp", "للشركات", "متكامل", "نظام", "نظام ERP متكامل", "نظام متكامل", "والتجار"]}, {"id": "erp-lms-crm", "trialDays": 7, "name": "نظام الإدارة المتكامل — ERP + LMS + CRM", "name_en": "Integrated ERP + LMS + CRM", "desc": "ERP وLMS وCRM في نظام واحد: مخازن ومبيعات وفواتير، كورسات وطلبة ومدربين، وعملاء وفرص بيع ومتابعة — نسخة ويب ونسخة أندرويد.", "desc_en": "ERP, LMS and CRM in one system: stock, sales and invoices; courses, students and trainers; customers, leads and follow-up — a web build and an Android build.", "usd": 75, "egp": null, "keys": ["crm", "lms", "إدارة التعلم", "الإدارة", "التعليمية", "المتكامل", "للشركات", "نظام", "نظام الإدارة المتكامل — ERP + LMS + CRM", "والمراكز"]}, {"id": "hr", "trialDays": 7, "name": "برنامج إدارة الموارد البشرية HR", "name_en": "HR & Payroll", "desc": "10 شيتات مترابطة على Excel: موظفين وحضور وإجازات وسلف ورواتب وقسيمة راتب وتقارير ولوحة تحكم — بدون ماكرو وشغال أوفلاين.", "desc_en": "10 linked Excel sheets: staff, attendance, leave, advances, payroll, payslip, reports and a dashboard — no macros, works offline.", "usd": 15, "egp": 800, "keys": ["hr", "إدارة", "البشرية", "الموارد", "برنامج", "برنامج إدارة الموارد البشرية HR", "للموارد", "موارد بشرية", "موظفين", "والمرتبات"]}, {"id": "makhzan", "trialDays": 7, "name": "نظام المخزون", "name_en": "Inventory", "desc": "أصناف ومخازن واستلام وصرف وتحويل وجرد وتنبيهات نقص وموردين وتقارير — الرصيد بيتظبط لوحده مع كل حركة.", "desc_en": "Items, warehouses, receiving, issuing, transfers, stock counts, low-stock alerts, suppliers and reports — the balance adjusts itself with every movement.", "usd": 100, "egp": 3500, "keys": ["inventory", "stock", "المخزون", "جرد", "للمخازن", "مخزن", "مخزون", "نظام", "نظام المخزون", "والشركات", "والمحلات"]}, {"id": "professor", "trialDays": 7, "name": "نظام البروفسير — المحاسبة", "name_en": "Professor Accounting", "desc": "محاسبة كاملة: دليل حسابات وقيود يومية ودفتر أستاذ وميزان مراجعة وميزانية وقائمة دخل وفواتير ومرتجعات وخزائن وضرائب وتقارير.", "desc_en": "Full accounting: chart of accounts, journal entries, ledger, trial balance, balance sheet, income statement, invoices, returns, cash boxes, tax and reports.", "usd": 150, "egp": 5000, "keys": ["accounting", "البروفسير", "المحاسبة", "بروفسير", "حسابات", "للشركات", "محاسبة", "نظام", "نظام البروفسير — المحاسبة", "والمكاتب"]}];
var COURSES=[{"name": "مسار مطور البرمجيات من الصفر للاحتراف", "name_en": "Software Developer Path", "desc": "من أساسيات علوم الحاسب والبرمجة، لبايثون والويب وReact وSQL وأدوات التطوير، لحد مشروع تخرج كامل.", "egp": 2500, "keys": ["البرمجيات", "الصفر", "للاحتراف", "مسار", "مسار مطور البرمجيات من الصفر للاحتراف", "مطور"]}, {"name": "C++ من الصفر للاحتراف", "name_en": "C++ from Zero to Professional", "desc": "من الأساسيات والذاكرة والـOOP، للقوالب والـSTL والثريدز — كود بيتكتب ويتشغل قدامك سطر بسطر، و7 مشاريع حقيقية.", "egp": 1800, "keys": ["C++ من الصفر للاحتراف", "الصفر", "للاحتراف"]}, {"name": "DevOps من الصفر للاحتراف", "name_en": "DevOps from Zero to Professional", "desc": "من لينكس والشبكات، لـGit والـCI/CD وخدمات السيرفر، ومن Docker وKubernetes لحد Terraform والمراقبة — 10 مستويات و80 درس و10 مشاريع و10 كتب، شرح بالعربي خطوة بخطوة.", "egp": 3500, "keys": ["DevOps", "DevOps من الصفر للاحتراف", "الصفر", "للاحتراف"]}, {"name": "كورس فول ستاك", "name_en": "Full-Stack Course", "desc": "من الصفر: HTML وCSS وجافاسكريبت وReact وباك إند وقواعد بيانات ونشر ومشاريع كاملة.", "egp": 4000, "keys": ["ستاك", "كورس", "كورس فول ستاك"]}, {"name": "بايثون من الصفر للاحتراف", "name_en": "Python from Zero to Professional", "desc": "بايثون بمشاريع حقيقية: كاشير، مخزن، بوتات، تطبيقات. الشرح سطر سطر.", "egp": 1000, "keys": ["الصفر", "بايثون", "بايثون من الصفر للاحتراف", "للاحتراف"]}, {"name": "أساسيات علوم الحاسب من الصفر", "name_en": "Computer Science Basics", "desc": "من إزاي الكمبيوتر بيفكر ويخزن البيانات، للنظام والملفات والخوارزميات وهياكل البيانات والشبكات والأمان، بكود سطر سطر.", "egp": 2500, "keys": ["أساسيات", "أساسيات علوم الحاسب من الصفر", "الحاسب", "الصفر", "علوم"]}, {"name": "C# من الأساس", "name_en": "C# from the Basics", "desc": "برمجة C# من الأساس لحد تطبيقات سطح المكتب وأندرويد (MAUI).", "egp": 1000, "keys": ["C# من الأساس", "الأساس"]}, {"name": "دارت وفلاتر", "name_en": "Dart & Flutter", "desc": "اعمل تطبيقات موبايل بـ Flutter من الصفر.", "egp": 2000, "keys": ["دارت", "دارت وفلاتر", "وفلاتر"]}, {"name": "ابني منصتك", "name_en": "Build Your Own Platform", "desc": "اتعلم تبني منصتك التعليمية بنفسك بأدوات مجانية.", "egp": 1000, "keys": ["ابني", "ابني منصتك", "منصتك"]}, {"name": "ابني صفحة هبوط بإيدك", "name_en": "Build a Landing Page", "desc": "تبني صفحة هبوط لبيع منتجات شركة تجريبية (30 منتج) بكود HTML وCSS وJS على VS Code.", "egp": 1000, "keys": ["ابني", "ابني صفحة هبوط بإيدك", "بإيدك", "صفحة", "هبوط"]}, {"name": "ابني متجرك بإيدك", "name_en": "Build Your Online Store", "desc": "متجر إلكتروني كامل بكود HTML وCSS وJavaScript: منتجات وصفحة لكل منتج، بحث وفلترة، سلة، إتمام طلب، وسجل مشتريات وفاتورة لكل طلب.", "egp": 1500, "keys": ["ابني", "ابني متجرك بإيدك", "بإيدك", "متجرك"]}, {"name": "كورس الإنجليزي (4 كورسات)", "name_en": "English Course (4 Courses)", "desc": "من الصفر لحد ما تتكلم بثقة، شرح بسيط بالمصري. 4 كورسات: Zero to Hero، المحادثة، القواعد، بناء الجمل.", "egp": 3000, "keys": ["الإنجليزي", "كورس", "كورس الإنجليزي (4 كورسات)", "كورسات"]}, {"name": "كورس الترجمة", "name_en": "Translation Course", "desc": "أساسيات الترجمة بالتطبيق العملي.", "egp": 750, "keys": ["الترجمة", "كورس", "كورس الترجمة"]}, {"name": "مهندس الذكاء الصناعي", "name_en": "AI Engineer", "desc": "asyncio وDocker وFastAPI وواجهات النماذج وRAG والوكلاء والإنتاج ووكلاء البرمجة.", "egp": 3000, "keys": ["الذكاء", "الصناعي", "مهندس", "مهندس الذكاء الصناعي"]}, {"name": "AI Agents – ابني وكلاء أذكياء", "name_en": "AI Agents", "desc": "ابني Agents ومساعدين أذكياء بمشاريع عملية ومشروع تخرج.", "egp": 2000, "keys": ["AI Agents – ابني وكلاء أذكياء", "Agents", "أذكياء", "ابني", "وكلاء"]}, {"name": "الذكاء الاصطناعي الشامل", "name_en": "AI in Full", "desc": "خريطة تعلم من بايثون والمكتبات للـ Machine Learning وDeep Learning وNLP وRAG وAI Agents.", "egp": 3000, "keys": ["الاصطناعي", "الذكاء", "الذكاء الاصطناعي الشامل", "الشامل"]}, {"name": "أساسيات الذكاء الاصطناعي", "name_en": "AI Foundations", "desc": "تأسيس نظري في الذكاء الاصطناعي: المفاهيم وأنواع التعلّم والفكرة اللي ورا الموديلات وإزاي تقرا نتيجتها — تمهيد قبل الشغل العملي.", "egp": 3000, "keys": ["أساسيات", "أساسيات الذكاء الاصطناعي", "الاصطناعي", "الذكاء"]}, {"name": "تحليل البيانات", "name_en": "Data Analysis", "desc": "تحليل بيانات بالذكاء الاصطناعي من الصفر لمشاريع.", "egp": 1500, "keys": ["البيانات", "تحليل", "تحليل البيانات"]}, {"name": "ابني بوتات", "name_en": "Build Your Own Bots", "desc": "ابني بوتات بنفسك من الصفر، 12 مشروع.", "egp": 3000, "keys": ["ابني", "ابني بوتات", "بوتات"]}, {"name": "n8n والأتمتة", "name_en": "n8n & Automation", "desc": "اربط شغلك واعمل أتمتة بدون كود.", "egp": 1500, "keys": ["n8n والأتمتة", "والأتمتة"]}, {"name": "الإعلانات الممولة", "name_en": "Paid Advertising", "desc": "إعلانات Meta وGoogle وYouTube وTikTok بمشاريع تطبيقية.", "egp": 1500, "keys": ["الإعلانات", "الإعلانات الممولة", "الممولة"]}, {"name": "السيو من الصفر", "name_en": "SEO from Zero", "desc": "اظهر في أول نتائج جوجل.", "egp": 1500, "keys": ["السيو", "السيو من الصفر", "الصفر"]}, {"name": "Odoo", "name_en": "Odoo", "desc": "تعلم نظام Odoo للشركات خطوة بخطوة.", "egp": 5000, "keys": ["Odoo"]}, {"name": "كورس البصمة", "name_en": "Attendance Course", "desc": "حضور وانصراف على جوجل شيت من غير أجهزة ولا اشتراكات. نسختين في كورس واحد: كيبورد أرقام وكروت QR.", "egp": 2000, "keys": ["البصمة", "كورس", "كورس البصمة"]}, {"name": "الأمن السيبراني والاختراق الأخلاقي", "name_en": "Cybersecurity & Ethical Hacking", "desc": "كورس الأمن السيبراني الدفاعي (حماية حساباتك وأجهزتك وشبكتك) + كورس الاختراق الأخلاقي في بيئة تدريب قانونية.", "egp": 1900, "keys": ["الأخلاقي", "الأمن", "الأمن السيبراني والاختراق الأخلاقي", "السيبراني", "والاختراق"]}, {"name": "Kali Linux", "name_en": "Kali Linux", "desc": "تعلم Kali Linux في بيئة تدريب قانونية.", "egp": 1500, "keys": ["Kali", "Kali Linux", "Linux"]}, {"name": "الجودة العامة للمصانع", "name_en": "Factory Quality Basics", "desc": "الجودة على أرض المصنع: أساسيات الجودة، المواصفات والقياس وAQL، أدوات الجودة السبعة، ISO 9001، وحل المشكلات.", "egp": 1500, "keys": ["الجودة", "الجودة العامة للمصانع", "العامة", "للمصانع"]}, {"name": "Machine Learning", "name_en": "Machine Learning", "desc": "7 مستويات و63 فيديو و7 مشاريع: من هندسة البيانات وأول موديل، للـMLOps والنصوص والـLLM وRAG والرؤية الحاسوبية والـTime Series والتوصية، لحد النشر في الإنتاج — وكل سطر كود بيتكتب ويتشغل قدامك بمخرجاته الحقيقية.", "egp": 4000, "keys": ["Learning", "Machine", "Machine Learning"]}];
var BOOKS=[{"name": "ابني برنامجك بايثون بإيدك", "egp": 300}, {"name": "أساسيات علوم الحاسب من الصفر", "egp": 750}, {"name": "الإنجليزي من الصفر للاحتراف", "egp": 750}, {"name": "ابني نموذج ذكائك بإيدك", "egp": 600}, {"name": "بناء الـ AI Agents بإيدك", "egp": 600}, {"name": "مهندس ذكاء صناعي", "egp": 900}, {"name": "الذكاء الاصطناعي الشامل من الصفر للاحتراف", "egp": 900}, {"name": "ابني أتمتتك بإيدك مع n8n", "egp": 450}, {"name": "السيو من الصفر للاحتراف", "egp": 450}, {"name": "ابني حملتك الإعلانية بإيدك", "egp": 450}, {"name": "ابني تطبيقك بإيدك: دارت وفلاتر", "egp": 600}, {"name": "ابني برنامجك بـ C# بإيدك", "egp": 300}, {"name": "أودو من الصفر للتشغيل", "egp": 600}, {"name": "أمن المعلومات بكالي لينكس", "egp": 450}, {"name": "الأمن السيبراني الدفاعي", "egp": 550}, {"name": "الاختراق الأخلاقي واختبار الاختراق", "egp": 550}, {"name": "كورس الجودة العامة للمصانع", "egp": 450}, {"name": "ابني متجرك بإيدك", "egp": 450}, {"name": "ابني منصتك", "egp": 300}, {"name": "كتاب البصمة", "egp": 600}, {"name": "ابني تحليل بياناتك بإيدك", "egp": 450}];
/* ===== Hany Bakr site chat — engine (core is pure, UI is separate) ===== */
var HANY_WA = ['201008219417', '201222903071'];

/* ---------- helpers ---------- */
var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

function norm(s) {
  s = String(s || '');
  s = s.replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; });
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.toLowerCase();
  s = s.replace(/[^\w\u0600-\u06FF]+/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function has(t, words) {
  for (var i = 0; i < words.length; i++) {
    var w = norm(words[i]);
    if (!w) continue;
    if (/^[a-z0-9 ]+$/.test(w)) {
      if (new RegExp('(^|[^a-z0-9])' + esc(w) + '(?=$|[^a-z0-9])').test(t)) return true;
    } else if (t.indexOf(w) > -1) return true;
  }
  return false;
}
function waLink(text) {
  return 'https://wa.me/' + HANY_WA[0] + '?text=' + encodeURIComponent(text || 'السلام عليكم، عاوز أستفسر عن البرامج');
}

/* ---------- core ---------- */
function coreAnswer(raw, lang, host) {
  var t = norm(raw);
  var en = lang === 'en';
  var usd = /github\.io$/.test(host || '');
  var R = { text: '', chips: [], wa: null };

  function priceOf(p) {
    if (usd && p.usd) return '$' + p.usd;
    if (p.egp) return p.egp + (en ? ' EGP' : ' جنيه');
    if (p.usd) return '$' + p.usd;
    return null;
  }
  function progById(id) { for (var i = 0; i < PROGRAMS.length; i++) if (PROGRAMS[i].id === id) return PROGRAMS[i]; return null; }

  /* find a program mentioned in the text */
  function findProgram() {
    var best = null, bestScore = 0;
    for (var i = 0; i < PROGRAMS.length; i++) {
      var p = PROGRAMS[i], score = 0;
      for (var k = 0; k < p.keys.length; k++) {
        var key = norm(p.keys[k]);
        if (!key) continue;
        if (t.indexOf(key) > -1) score += key.split(' ').length * 2 + key.length / 10;
      }
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return bestScore >= 2 ? best : null;
  }
  function findCourse() {
    var best = null, bestScore = 0;
    for (var i = 0; i < COURSES.length; i++) {
      var c = COURSES[i], score = 0;
      for (var k = 0; k < c.keys.length; k++) {
        var key = norm(c.keys[k]);
        if (key && t.indexOf(key) > -1) score += key.split(' ').length * 2 + key.length / 10;
      }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return bestScore >= 2 ? best : null;
  }

  function waFor(subject) {
    return en ? ('Hello, I want to ask about ' + subject)
              : ('السلام عليكم، عاوز أستفسر عن ' + subject);
  }

  function programPrice(p) {
    var pr = priceOf(p);
    if (!pr) {
      R.text = en
        ? (p.name_en + ': price is on WhatsApp — send me a message and I will tell you right away.')
        : (p.name + ': سعره على واتساب — كلّمني وأقولهولك على طول.');
      R.wa = waFor(p.name);
      return;
    }
    if (en) {
      R.text = p.name_en + ' — ' + pr + '. ' + (p.trialDays === 7 ? '7-day free trial, then it unlocks with a code from me.' : '7-day free trial, then it unlocks with a code from me.') +
        ' It works offline and runs on phone and computer.';
    } else {
      R.text = p.name + ' — ' + pr + '. ' + (p.trialDays === 7 ? 'التجربة 7 أيام مجانًا، وبعدها بيتفعّل بكود من عندي.' : 'التجربة 7 أيام مجانًا، وبعدها بيتفعّل بكود من عندي.') +
        ' وبيشتغل أوفلاين على الموبايل والكمبيوتر.';
    }
    R.chips = en ? ['How do I order?', 'What is included?', 'Try the demo'] : ['إزاي أشتري؟', 'إيه اللي جواه؟', 'أجرب نسخة تجريبية'];
    R.wa = waFor(p.name);
  }

  function programInfo(p) {
    var pr = priceOf(p);
    if (en) {
      R.text = p.name_en + ' — ' + p.desc_en + '\n' + (pr ? 'Price: ' + pr + '.' : 'Price is on WhatsApp.');
    } else {
      R.text = p.name + ' — ' + p.desc + '\n' + (pr ? 'السعر: ' + pr + '.' : 'السعر على واتساب.');
    }
    R.chips = en ? ['Price?', 'How do I order?'] : ['السعر كام؟', 'إزاي أشتري؟'];
    R.wa = waFor(p.name);
  }

  var prog = findProgram();
  var course = findCourse();

  /* 1. greeting */
  if (!t || has(t, ['السلام عليكم', 'سلام عليكم', 'اهلا', 'هاي', 'هلا', 'hi', 'hello', 'hey', 'صباح الخير', 'مساء الخير'])) {
    R.text = en
      ? 'Hi! I am Hany Bakr\'s assistant. Ask me about any program or course: what it does, its price, the free trial, or how to order. If I do not know something I will pass you to Hany on WhatsApp.'
      : 'أهلًا بيك 👋 أنا مساعد م. هاني بكر. اسألني عن أي برنامج أو كورس: بيعمل إيه، سعره كام، التجربة المجانية، أو إزاي تطلب. ولو حاجة مش متأكد منها هحوّلك لهاني على واتساب على طول.';
    R.chips = en ? ['Show programs', 'Show courses', 'Prices', 'Free trial', 'How do I order?'] : ['البرامج', 'الكورسات', 'الأسعار', 'التجربة المجانية', 'إزاي أطلب؟'];
    return R;
  }

  /* 2. thanks / bye */
  if (has(t, ['شكرا', 'متشكر', 'تسلم', 'thanks', 'thank you'])) {
    R.text = en ? 'Any time. If you want to order or ask something else, Hany is on WhatsApp.'
                : 'العفو، تحت أمرك. لو عايز تطلب أو تسأل في حاجة تانية، هاني موجود على واتساب.';
    R.wa = waFor(en ? 'your programs' : 'البرامج');
    return R;
  }

  /* 3. human / complaint */
  if (has(t, ['عايز اكلم حد', 'اكلم هاني', 'مكالمه', 'رقم تليفون', 'حد بشري', 'human', 'call you', 'talk to hany', 'support', 'دعم'])) {
    R.text = en ? 'Sure — talk to Hany directly on WhatsApp: 01008219417 or 01222903071. He replies himself.'
                : 'تحت أمرك — كلّم هاني بنفسه على واتساب: 01008219417 أو 01222903071. بيرد بنفسه.';
    R.wa = waFor(en ? 'support' : 'الدعم');
    return R;
  }

  /* 4. trial */
  if (has(t, ['تجربه', 'تجريبيه', 'مجانا', 'فري', 'trial', 'free', 'ديمو', 'demo', 'اجرب'])) {
    R.text = en
      ? 'Every program has a 7-day free trial with no code: open it, use it with your own data. When the trial ends it locks until you enter the activation code I send you. You can try any program from its page on the site.'
      : 'كل برنامج عليه تجربة 7 أيام مجانًا ومن غير كود: تفتحه وتشتغل عليه ببياناتك. لما التجربة تخلص بيقفل لحد ما تحط كود التفعيل اللي ببعتهولك. وتقدر تجرب أي برنامج من صفحته على الموقع.';
    R.chips = en ? ['Prices', 'How do I order?'] : ['الأسعار', 'إزاي أطلب؟'];
    if (prog) { R.text += en ? ('\n' + prog.name_en + ' is on a 7-day trial too.') : ('\n' + prog.name + ' كمان عليه نفس التجربة.'); R.wa = waFor(prog.name); }
    return R;
  }

  /* 5. price questions */
  var priceAsked = has(t, ['سعر', 'سعره', 'سعرها', 'اسعار', 'أسعار', 'بكام', 'كام', 'ثمن', 'price', 'prices', 'cost', 'how much', 'بكم']);
  if (priceAsked && prog) { programPrice(prog); return R; }
  if (priceAsked && course) {
    R.text = en ? (course.name_en + ' — ' + course.egp + ' EGP. You can ask for a free sample before you buy.')
                : (course.name + ' — ' + course.egp + ' جنيه. وتقدر تطلب عينة مجانية قبل ما تشتري.');
    R.chips = en ? ['How do I order?', 'Show courses'] : ['إزاي أطلب؟', 'الكورسات'];
    R.wa = waFor(course.name);
    return R;
  }
  if (priceAsked) {
    var sample = ['kasir', 'alum', 'moqawalat', 'professor'].map(progById).filter(Boolean).map(function (p) {
      var pr = priceOf(p); return (en ? p.name_en : p.name) + (pr ? ' ' + pr : '');
    }).filter(Boolean).join(en ? ' · ' : ' · ');
    R.text = en
      ? ('Prices depend on the program. For example: ' + sample + '. Tell me the name of the program or course and I give you the exact figure.')
      : ('الأسعار على حسب البرنامج. مثلًا: ' + sample + '. قولّي اسم البرنامج أو الكورس وأنا أقولك الرقم بالظبط.');
    R.chips = en ? ['Cashier', 'Pharmacy', 'Clinic', 'All programs'] : ['كاشير', 'صيدلية', 'عيادة', 'كل البرامج'];
    return R;
  }

  /* 6. program info (name mentioned, no price asked) */
  if (prog) { programInfo(prog); return R; }

  /* 7. courses */
  if (has(t, ['كورس', 'كورسات', 'دوره', 'دورات', 'course', 'courses', 'تعلم', 'اتعلم'])) {
    var names = COURSES.slice(0, 6).map(function (c) { return (en ? c.name_en : c.name) + ' (' + c.egp + (en ? ' EGP' : ' جنيه') + ')'; });
    R.text = en
      ? ('We have ' + COURSES.length + ' Arabic courses from zero to professional, each with its book and practical projects. For example: ' + names.join('، ') + '. Tell me the course name and I give you its price, or say "all courses".')
      : ('عندنا ' + COURSES.length + ' كورس بالعربي من الصفر للاحتراف، وكل كورس معاه كتابه وتطبيق عملي. مثلًا: ' + names.join('، ') + '. قولّي اسم الكورس وأنا أقولك سعره، أو اكتب «كل الكورسات».');
    R.chips = en ? ['All courses', 'Prices', 'Free sample'] : ['كل الكورسات', 'الأسعار', 'عينة مجانية'];
    return R;
  }
  if (has(t, ['كل الكورسات', 'قائمه الكورسات', 'all courses'])) {
    R.text = COURSES.map(function (c) { return '• ' + (en ? c.name_en : c.name) + ' — ' + c.egp + (en ? ' EGP' : ' جنيه'); }).join('\n');
    R.wa = waFor(en ? 'the courses' : 'الكورسات');
    return R;
  }

  /* 8. programs list */
  if (has(t, ['البرامج', 'برنامج', 'برامج', 'program', 'programs', 'انظمه', 'نظام', 'software', 'ابلكيشن', 'تطبيق'])) {
    var top = ['kasir', 'eyada', 'pharmacy', 'resto', 'gym', 'bosma'];
    R.text = en
      ? ('We have ' + PROGRAMS.length + ' ready Arabic programs: cashier and stock, pharmacy, clinic, restaurant, gym, workshop, and more — each one sold once, works offline, with a 7-day trial. Which business is yours?')
      : ('عندنا ' + PROGRAMS.length + ' برنامج جاهز بالعربي: كاشير ومخزن، صيدلية، عيادة، مطعم، جيم، ورشة، وغيرهم — كل برنامج دفعة واحدة، بيشتغل أوفلاين، وعليه تجربة 7 أيام. شغلك إيه؟');
    R.chips = en ? ['Cashier', 'Pharmacy', 'Clinic', 'Restaurant', 'All programs'] : ['كاشير', 'صيدلية', 'عيادة', 'مطعم', 'كل البرامج'];
    return R;
  }
  if (has(t, ['كل البرامج', 'قائمه البرامج', 'all programs'])) {
    R.text = PROGRAMS.map(function (p) {
      var pr = priceOf(p);
      return '• ' + (en ? p.name_en : p.name) + (pr ? ' — ' + pr : (en ? ' — on WhatsApp' : ' — على واتساب'));
    }).join('\n');
    R.wa = waFor(en ? 'the programs' : 'البرامج');
    return R;
  }

  /* 9. ordering */
  if (has(t, ['اشتري', 'اشترى', 'اطلب', 'طلب', 'ازاي اشتري', 'buy', 'order', 'payment', 'دفع', 'فودافون كاش', 'انستاباي', 'instapay', 'فيزا'])) {
    R.text = en
      ? 'Ordering is simple:\n1. Tell me which program (or send it on WhatsApp).\n2. You pay once — Vodafone Cash or InstaPay — or monthly rent if you prefer.\n3. I send you the link and the files, plus the activation code.\n4. Install it on your phone or computer; it works offline after the first open.'
      : 'الطلب بسيط:\n1. قولّي البرنامج اللي عاجبك (أو ابعتهولي على واتساب).\n2. تدفع دفعة واحدة — فودافون كاش أو إنستاباي — أو إيجار شهري لو تحب.\n3. أبعتلك اللينك والملفات وكود التفعيل.\n4. تركّبه على الموبايل أو الكمبيوتر، وبيشتغل أوفلاين بعد أول فتحة.';
    R.chips = en ? ['Prices', 'Free trial', 'Lifetime or monthly?'] : ['الأسعار', 'التجربة المجانية', 'مدى الحياة ولا إيجار؟'];
    R.wa = waFor(en ? 'ordering' : 'الطلب');
    return R;
  }

  /* 10. licence */
  if (has(t, ['ترخيص', 'كود', 'تفعيل', 'مدي الحياه', 'مدى الحياه', 'ايجار', 'license', 'licence', 'code', 'activation', 'rent', 'monthly', 'اشتراك'])) {
    R.text = en
      ? 'You buy a lifetime licence, or rent monthly if you prefer (the accounting system and some big systems are yearly). After the 7-day trial the program locks and you enter the code I send you — the code is checked on the server, so changing the phone date does not unlock it.'
      : 'بتشتري ترخيص مدى الحياة، أو إيجار شهري لو تحب (نظام المحاسبة وبعض الأنظمة الكبيرة اشتراك سنوي). بعد تجربة الـ7 أيام البرنامج بيقفل وبتدخل الكود اللي ببعتهولك — والكود بيتأكد من السيرفر، فتغيير تاريخ الموبايل مش بيفتحه.';
    R.chips = en ? ['How do I order?', 'Prices'] : ['إزاي أطلب؟', 'الأسعار'];
    return R;
  }

  /* 11. offline */
  if (has(t, ['اوفلاين', 'بدون نت', 'من غير نت', 'انترنت', 'offline', 'internet'])) {
    R.text = en
      ? 'Yes — every program works offline after the first open. Your data stays on your device, and with the licence it also syncs to the server so a new phone or a wiped browser does not lose it.'
      : 'أيوه — كل البرامج بتشتغل أوفلاين بعد أول فتحة. بياناتك بتتحفظ على جهازك، ومع الترخيص بتتزامن على السيرفر كمان، فلو غيّرت الموبايل أو مسحت المتصفح مش بتخسرها.';
    R.chips = en ? ['Prices', 'How do I order?'] : ['الأسعار', 'إزاي أطلب؟'];
    return R;
  }

  /* 12a. whatsapp bot */
  if (has(t, ['بوت واتساب', 'واتساب بوت', 'whatsapp bot', 'شات بوت'])) {
    R.text = en
      ? 'Yes — Hany builds a WhatsApp bot on your own number: it answers customers, sends the catalogue, takes orders and sends a payment link. Note that Meta charges for conversations above the free monthly limit, and template messages need approval.'
      : 'أيوه — هاني بيعمل بوت واتساب على رقمك: يرد على العملاء، يبعت الكتالوج، يستقبل الطلبات، ويبعت لينك دفع. وخد بالك إن ميتا بتحاسب على المحادثات اللي بعد الحد المجاني الشهري، ورسايل القوالب محتاجة موافقة.';
    R.wa = waFor(en ? 'a WhatsApp bot' : 'بوت واتساب');
    return R;
  }

  /* 12. custom work */
  if (has(t, ['موقع', 'تطبيق اندرويد', 'ايفون', 'مخصص', 'علي المقاس', 'custom', 'website', 'android', 'iphone', 'app', 'بوت'])) {
    R.text = en
      ? 'Hany builds custom websites, Android and iPhone apps, and custom systems. Send him what your work needs on WhatsApp and he replies within one working day with a price.'
      : 'هاني بيعمل مواقع وتطبيقات أندرويد وآيفون وأنظمة مخصصة. ابعتهوله شغلك محتاج إيه على واتساب، وبيرد عليك بسعر في خلال يوم عمل.';
    R.wa = waFor(en ? 'a custom app or website' : 'تطبيق أو موقع مخصص');
    return R;
  }

  /* 13. books */
  if (has(t, ['كتاب', 'كتب', 'book', 'books', 'pdf'])) {
    R.text = en
      ? 'We have ' + BOOKS.length + ' Arabic PDF books (300–900 EGP each), each one the book of its course. Tell me the topic and I give you the price.'
      : 'عندنا ' + BOOKS.length + ' كتاب PDF بالعربي (من 300 لـ900 جنيه)، وكل كتاب هو كتاب الكورس بتاعه. قولّي الموضوع وأنا أقولك السعر.';
    R.wa = waFor(en ? 'the books' : 'الكتب');
    return R;
  }

  /* 14. whatsapp numbers */
  if (has(t, ['واتساب', 'رقم', 'whatsapp', 'number', 'تواصل', 'contact'])) {
    R.text = en ? 'WhatsApp: 01008219417 or 01222903071 — Hany answers himself.'
                : 'واتساب: 01008219417 أو 01222903071 — وهاني بيرد بنفسه.';
    R.wa = waFor(en ? 'your programs' : 'البرامج');
    return R;
  }

  /* 15. unknown → hand over, never guess */
  R.text = en
    ? 'I am not sure about that one, and I would rather not give you a wrong answer. Send it to Hany on WhatsApp and he will answer you himself.'
    : 'الحتة دي مش متأكد منها، ومش عايز أقولك حاجة غلط. ابعتها لهاني على واتساب وهو يرد عليك بنفسه.';
  R.chips = en ? ['Show programs', 'Prices', 'How do I order?'] : ['البرامج', 'الأسعار', 'إزاي أطلب؟'];
  R.wa = raw;
  return R;
}

/* ---------- UI ---------- */
(function () {
  if (typeof document === 'undefined' || window.__hanyChatLoaded) return;
  window.__hanyChatLoaded = true;

  var host = location.hostname;
  var WAFIRST = '201008219417';

  function lang() {
    var l = (document.documentElement.lang || 'ar').toLowerCase();
    return l.indexOf('en') === 0 ? 'en' : 'ar';
  }
  var T = {
    ar: { title: 'مساعد م. هاني بكر', sub: 'برد على أسئلتك فورًا', open: 'اسأل عن البرامج والكورسات', ph: 'اكتب سؤالك…', send: 'إرسال', wa: 'اطلب على واتساب', close: 'إغلاق', live: 'المحادثة' },
    en: { title: 'Hany Bakr assistant', sub: 'Answers your questions now', open: 'Ask about programs and courses', ph: 'Type your question…', send: 'Send', wa: 'Order on WhatsApp', close: 'Close', live: 'Chat' }
  };

  var css = ''
    + '.hb-chat-btn{position:fixed;right:18px;left:auto;bottom:18px;z-index:2147483400;display:grid;place-items:center;width:52px;height:52px;padding:0;border:0;border-radius:50%;cursor:pointer;'
    + 'background:linear-gradient(135deg,#ffd479,#e0a33a);color:#1a1204;font:800 15px/1 "Cairo",system-ui,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,.38);transition:transform .16s ease,box-shadow .16s ease}'
    + '.hb-chat-btn:hover{transform:translateY(-2px);box-shadow:0 16px 36px rgba(0,0,0,.45)}'
    + '.hb-chat-btn svg{width:24px;height:24px;fill:#1a1204}'
    + '.hb-chat-btn .hb-lbl,.hb-chat-btn .dot{display:none}'
    + '.hb-chat-btn .dot{width:8px;height:8px;border-radius:50%;background:#12b76a;box-shadow:0 0 0 0 rgba(18,183,106,.6);animation:hbPulse 2.4s infinite}'
    + '@keyframes hbPulse{0%{box-shadow:0 0 0 0 rgba(18,183,106,.55)}70%{box-shadow:0 0 0 10px rgba(18,183,106,0)}100%{box-shadow:0 0 0 0 rgba(18,183,106,0)}}'
    + '.hb-chat{position:fixed;bottom:18px;inset-inline-start:18px;z-index:2147483500;width:372px;max-width:calc(100vw - 24px);height:min(620px,calc(100dvh - 96px));display:none;flex-direction:column;'
    + 'background:var(--surface,#111c31);color:var(--text,#eaf1fb);border:1px solid var(--line2,rgba(255,255,255,.18));border-radius:20px;box-shadow:0 26px 70px rgba(0,0,0,.55);overflow:hidden;font-family:"Cairo",system-ui,sans-serif;direction:inherit}'
    + '.hb-chat.on{display:flex}'
    + '.hb-hd{display:flex;align-items:center;gap:11px;padding:13px 15px;background:linear-gradient(135deg,#1b1405,#2a1e06 60%,#1b1405);border-bottom:1px solid rgba(255,196,107,.28)}'
    + '[data-theme="light"] .hb-hd{background:linear-gradient(135deg,#fff6e3,#ffedcc);border-bottom-color:rgba(168,106,0,.2)}'
    + '.hb-av{width:38px;height:38px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;background:linear-gradient(135deg,#ffd479,#c98a24);color:#1a1204;font-weight:900;font-size:17px}'
    + '.hb-hd b{display:block;font-size:15.5px;line-height:1.25;color:#ffe9bd}'
    + '[data-theme="light"] .hb-hd b{color:#5a3a00}'
    + '.hb-hd small{display:block;font-size:12px;color:#d8bd8a}'
    + '[data-theme="light"] .hb-hd small{color:#8a6a2e}'
    + '.hb-x{margin-inline-start:auto;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:inherit;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:17px;line-height:1}'
    + '[data-theme="light"] .hb-x{background:rgba(0,0,0,.05);border-color:rgba(0,0,0,.12)}'
    + '.hb-bd{flex:1;overflow:auto;padding:14px 13px 6px;display:flex;flex-direction:column;gap:9px;scrollbar-width:thin}'
    + '.hb-m{max-width:86%;padding:10px 13px;border-radius:15px;font-size:14.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word}'
    + '.hb-m.b{align-self:flex-start;background:var(--surface2,#16233c);border:1px solid var(--line,rgba(255,255,255,.10));border-start-start-radius:5px}'
    + '.hb-m.u{align-self:flex-end;background:linear-gradient(135deg,#ffd479,#e0a33a);color:#1a1204;font-weight:700;border-end-end-radius:5px}'
    + '.hb-typing{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:var(--surface2,#16233c);border-radius:15px;border-start-start-radius:5px}'
    + '.hb-typing i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.45;animation:hbB 1.2s infinite}'
    + '.hb-typing i:nth-child(2){animation-delay:.15s}.hb-typing i:nth-child(3){animation-delay:.3s}'
    + '@keyframes hbB{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:.9}}'
    + '.hb-chips{display:flex;flex-wrap:wrap;gap:7px;padding:2px 13px 10px}'
    + '.hb-chips button{background:transparent;border:1px solid var(--line2,rgba(255,255,255,.18));color:var(--gold,#ffc46b);border-radius:999px;padding:7px 12px;font:700 13px/1 "Cairo",system-ui,sans-serif;cursor:pointer}'
    + '.hb-chips button:hover{background:rgba(255,196,107,.12)}'
    + '.hb-ft{border-top:1px solid var(--line,rgba(255,255,255,.10));padding:9px 11px;display:flex;flex-direction:column;gap:8px;background:var(--bg2,#0e1729)}'
    + '.hb-in{display:flex;gap:7px;align-items:center}'
    + '.hb-in input{flex:1;min-width:0;background:var(--surface,#111c31);border:1px solid var(--line2,rgba(255,255,255,.18));color:var(--text,#eaf1fb);border-radius:12px;padding:11px 13px;font:400 14.5px/1.2 "Cairo",system-ui,sans-serif;outline:none}'
    + '.hb-in input:focus{border-color:var(--gold,#ffc46b)}'
    + '.hb-in button{flex:0 0 auto;width:42px;height:42px;border-radius:12px;border:0;cursor:pointer;background:linear-gradient(135deg,#ffd479,#e0a33a);color:#1a1204;display:grid;place-items:center}'
    + '.hb-in button svg{width:19px;height:19px;fill:currentColor}'
    + '.hb-wa{display:flex;align-items:center;justify-content:center;gap:8px;background:#25d366;color:#04240f;text-decoration:none;font-weight:800;font-size:14px;padding:11px;border-radius:12px}'
    + '.hb-wa svg{width:18px;height:18px;fill:#04240f}'
    + '@media (max-width:520px){.hb-chat{inset-inline-start:0;bottom:0;width:100%;max-width:100%;height:100dvh;border-radius:0;border:0}'
    + '.hb-chat-btn{right:12px;left:auto;bottom:16px;width:52px;height:52px;padding:0}}'
    + '@media (prefers-reduced-motion:reduce){.hb-chat-btn,.hb-chat-btn .dot,.hb-typing i{animation:none;transition:none}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var btn = document.createElement('button');
  btn.className = 'hb-chat-btn';
  btn.type = 'button';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.9 3 2.8 6.4 2.8 10.6c0 2.3 1.3 4.4 3.4 5.8-.2 1-.8 2.3-1.6 3.3 1.7-.2 3.4-.9 4.7-1.9 1 .3 2 .4 3 .4 5.1 0 9.2-3.4 9.2-7.6S17.1 3 12 3z"/></svg><span class="hb-lbl"></span><span class="dot"></span>';
  var panel = document.createElement('div');
  panel.className = 'hb-chat';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat');
  panel.innerHTML = '<div class="hb-hd"><span class="hb-av">ه</span><div><b class="hb-title"></b><small class="hb-sub"></small></div><button class="hb-x" type="button" aria-label="close">×</button></div>'
    + '<div class="hb-bd" aria-live="polite"></div><div class="hb-chips"></div>'
    + '<div class="hb-ft"><div class="hb-in"><input class="hb-q" type="text" autocomplete="off"><button class="hb-s" type="button" aria-label="send"><svg viewBox="0 0 24 24"><path d="M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z"/></svg></button></div>'
    + '<a class="hb-wa" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm5.1 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1-.4-.1-1-.3-1.7-.6-3-1.3-4.9-4.3-5-4.5-.2-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.3.5-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.3.3c-.1.2-.3.3-.1.6.1.3.6 1.1 1.3 1.8.9.8 1.7 1.1 2 1.2.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l2 .9c.2.1.4.2.4.3.1.2.1.7-.1 1.2z"/></svg><span class="hb-walbl"></span></a></div>';

  document.body.appendChild(btn);
  function place() {
    var wa = window.innerWidth <= 560 ? document.querySelector('.waF') : null;
    if (wa && getComputedStyle(wa).display !== 'none') {
      var r = wa.getBoundingClientRect();
      if (r.height > 20 && window.innerHeight - r.top < 220) { btn.style.bottom = Math.round(window.innerHeight - r.top + 10) + 'px'; return; }
    }
    btn.style.bottom = '';
  }
  place(); setTimeout(place, 600); setTimeout(place, 1800);
  window.addEventListener('resize', place);
  document.body.appendChild(panel);

  var $ = function (s) { return panel.querySelector(s); };
  var bd = $('.hb-bd'), chipsEl = $('.hb-chips'), input = $('.hb-q'), waA = $('.hb-wa');
  var lastWa = null;

  function applyLang() {
    var t = T[lang()];
    $('.hb-title').textContent = t.title;
    $('.hb-sub').textContent = t.sub;
    var lbl = btn.querySelector('.hb-lbl'); if (lbl) lbl.textContent = t.open;
    input.placeholder = t.ph;
    $('.hb-walbl').textContent = t.wa;
    $('.hb-x').setAttribute('aria-label', t.close);
    btn.setAttribute('aria-label', t.open);
    if (!lastWa) lastWa = waLink(lang() === 'en' ? 'Hello, I want to ask about your programs' : 'السلام عليكم، عاوز أستفسر عن البرامج');
    waA.href = lastWa;
    document.documentElement.dir = document.documentElement.dir || 'rtl';
  }

  function bubble(text, who) {
    var d = document.createElement('div');
    d.className = 'hb-m ' + who;
    d.textContent = text;
    bd.appendChild(d);
    bd.scrollTop = bd.scrollHeight;
    return d;
  }
  function typing(on) {
    var t = bd.querySelector('.hb-typing');
    if (on && !t) {
      var d = document.createElement('div');
      d.className = 'hb-typing';
      d.innerHTML = '<i></i><i></i><i></i>';
      bd.appendChild(d); bd.scrollTop = bd.scrollHeight;
    } else if (!on && t) t.remove();
  }
  function chips(list) {
    chipsEl.innerHTML = '';
    (list || []).forEach(function (label) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = label;
      b.onclick = function () { send(label); };
      chipsEl.appendChild(b);
    });
  }

  var busy = false;
  function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    busy = true;
    bubble(text, 'u');
    input.value = '';
    chips([]);
    typing(true);
    var r = coreAnswer(text, lang(), host);
    setTimeout(function () {
      typing(false);
      bubble(r.text, 'b');
      chips(r.chips);
      if (r.wa) { lastWa = waLink(r.wa); waA.href = lastWa; }
      busy = false;
      input.focus();
    }, 380 + Math.min(500, r.text.length * 4));
  }

  function open() {
    panel.classList.add('on');
    btn.style.display = 'none';
    applyLang();
    if (!bd.children.length) {
      var r = coreAnswer('', lang(), host);
      bubble(r.text, 'b');
      chips(r.chips);
      lastWa = waLink(lang() === 'en' ? 'Hello, I want to ask about your programs' : 'السلام عليكم، عاوز أستفسر عن البرامج');
      waA.href = lastWa;
    }
    setTimeout(function () { input.focus(); }, 60);
  }
  function close() {
    panel.classList.remove('on');
    btn.style.display = '';
  }

  btn.onclick = open;
  $('.hb-x').onclick = close;
  $('.hb-s').onclick = function () { send(input.value); };
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(input.value); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('on')) close(); });

  applyLang();
  // follow the site's language switch
  document.addEventListener('click', function () { setTimeout(applyLang, 60); }, true);
})();

})();

/* ===== شريط عرض الإطلاق على صفحات البرامج ===== */
(function () {
  try {
    var path = location.pathname;
    var isProgram = path === '/programs/' || /^\/programs\/[^\/]+\/?$/.test(path);
    if (!isProgram) return;
    if (document.querySelector('.launch-offer')) return;
    var bar = document.createElement('div');
    bar.className = 'launch-offer';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'عرض الإطلاق');
    bar.style.cssText = 'display:block;background:linear-gradient(90deg,#6d28d9 0%,#22c55e 55%,#15803d 100%);color:#fff;border-bottom:1px solid rgba(0,0,0,.28)';
    bar.innerHTML = '<div style="max-width:1120px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;text-align:center">'
      + '<span style="display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.34);border-radius:999px;padding:3px 11px;font-size:12.5px;font-weight:900;letter-spacing:.3px;white-space:nowrap">'
      + '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="fill:currentColor;flex:0 0 auto"><path d="M12 2l2.1 5.6L20 9.7l-4.4 3.9 1.3 5.9L12 16.6 7.1 19.5l1.3-5.9L4 9.7l5.9-2.1z"/></svg>عرض إطلاق</span>'
      + '<span style="font-size:clamp(13.5px,3.5vw,16px);font-weight:900;line-height:1.6">أول 3 عملاء لأي برنامج — خصم 500 جنيه على الترخيص مدى الحياة، والتركيب والتدريب مجانًا</span>'
      + '</div>';
    var head = document.querySelector('header.top');
    if (head && head.parentNode) head.parentNode.insertBefore(bar, head);
    else document.body.insertBefore(bar, document.body.firstChild);
  } catch (e) {}
})();
