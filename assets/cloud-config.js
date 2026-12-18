/* إعدادات طبقة السيرفر — مكان واحد بيتغير لما الـAPI يوصل */
window.CLOUD_CONFIG = {
  api: '',            // مثال: https://apps-api.<account>.workers.dev
  enabled: false,     // true = التجربة والقفل من السيرفر
  app: null,          // اسم البرنامج الحالي (بيتحدد من الصفحة)
  graceHours: 24      // لو السيرفر مش متاح: نسمح بالشغل كام ساعة بعد آخر تحقق ناجح
};
