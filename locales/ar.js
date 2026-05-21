window.LOCALES = window.LOCALES || {};
window.LOCALES.ar = {
  appName: 'ShahdGPT',
  appTagline: 'شات وصور وفيرجن وصوت في واجهة واحدة مرتبة.',
  nav: {
    chat: 'شات',
    image: 'صورة',
    vision: 'رؤية',
    speech: 'صوت'
  },
  sidebar: {
    newChat: 'شات جديد',
    recent: 'المحادثات الأخيرة',
    empty: 'لا توجد محادثات بعد.'
  },
  composer: {
    chat: 'اسأل أي شيء...',
    image: 'صف الصورة التي تريدها...',
    vision: 'اسأل عن الصورة المرفقة...',
    speech: 'اكتب النص الذي تريد سماعه...'
  },
  welcome: {
    heading: 'ابدأ المحادثة مباشرة .',
    body: 'التطبيق يفتح على الشات فورًا، ورفع الصورة يظهر فقط عند الحاجة.'
  },
  emptyState: {
    title: 'جاهز وقت ما تحب',
    body: 'اختار المود، اكتب رسالتك، والمساعد يرد فورًا.'
  },
  models: {
    chat: 'gpt-4o-mini',
    image: 'gpt-image-1',
    vision: 'gpt-4o-mini',
    speech: 'gpt-4o-mini-tts'
  },
  featureCards: {
    chat: {
      title: 'شات',
      description: 'محادثة عامة، أفكار، ومساعدة سريعة.'
    },
    image: {
      title: 'صورة',
      description: 'حوّل الوصف النصي إلى صورة.'
    },
    vision: {
      title: 'رؤية',
      description: 'ارفع صورة واسأل عنها مباشرة.'
    },
    speech: {
      title: 'صوت',
      description: 'حوّل النص إلى صوت من صندوق الكتابة.'
    }
  },
  status: {
    missingKey: 'ضع مفتاح OpenAI داخل config.js قبل الإرسال.',
    imageTooLarge: 'الصورة كبيرة جدًا. الحد الأقصى 20MB.',
    imageInvalid: 'اختر ملف صورة فقط.',
    attached: 'تم إرفاق الصورة',
    remove: 'إزالة',
    hereYouGo: 'تفضل.',
    noResponse: 'لا يوجد رد',
    apiErrorPrefix: 'خطأ:',
    loading: 'جاري التحميل...'
  }
};
