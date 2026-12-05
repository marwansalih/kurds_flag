// Kurdistan Flag Frame: the whole app (moved out of index.html, issue #15).
// Loaded as an ES module: strict mode, runs after the page is parsed.
{
const C={red:'#ED2024',white:'#FFFFFF',green:'#278E43',gold:'#FEBD11'};
const S=1080,PERIOD=2,MAXVID=60,TAU=Math.PI*2,SITE='https://marwansalih.github.io/kurds_flag/';
/** Element by id, and elements by selector. Typed loosely until the UI code moves into typed modules (#15). @type {(id: string) => any} */
const $=id=>document.getElementById(id);
/** @type {(sel: string) => any} */
const qsa=sel=>document.querySelectorAll(sel);
const cv=$('cv'),ctx=cv.getContext('2d'),vid=$('vid');

/* language */
const T={
 en:{title:'Kurdistan Flag Frame',install:'Install app',installT:'Install on iPhone',ios1:'Tap the Share button in Safari’s toolbar.',ios2:'Choose “Add to Home Screen”, then tap Add.',iosApp:'First open this page in Safari (menu ••• → Open in browser).',gotIt:'Got it',add:'Add your photo or video',upload:'Upload photo or video',change:'Change photo or video',frame:'Frame',adjust:'Adjust',text:'Text',animate:'Animate',alpha:'Flag strength',size:'Frame size',zoom:'Zoom',speed:'Speed',start:'Start',length:'Length',enhance:'Enhance photo',reset:'Reset adjustments',showText:'Show text',picture:'Picture',story:'Story',video:'Video',save:'Save',close:'Close',cancel:'Cancel',footer:'Your photos and videos never leave your device.',privacy:'Privacy',privacy1:'Your photos and videos never leave your device. Everything is made in your browser.',privacy2:'We count visits and saved pictures with GoatCounter, without cookies or personal data.',privacy3:'Your settings, such as language, are saved only on this device.',
  nPic:'Picture: 1080 × 1080 for any profile. Story: a 1080 × 1920 post that invites friends. Turn on Animate for GIF and video.',nAnim:'GIF and video loop the animation. Profile pictures must be still: use Picture.',nVid:'Video: your clip with the flag, up to 60 s, with sound.',
  rPic:'Ready for any profile picture.',rStory:'Post it to your Story to invite friends.',rGif:'Moving GIF for posts, Stories and chats. Profile pictures must be still: use Picture.',rVid:'For Stories, Reels, WhatsApp status and Facebook profile video.',
  recording:'Recording…',recClip:'Recording your clip in real time…',saved:'Saved',resetDone:'Adjustments reset',undone:'Undone',face:'Face centred',faceOff:'Automatic face centring isn’t available offline.',faceErr:'Automatic face centring isn’t available right now.',finding:'Finding face…',
  eVideo:'This video format is not supported here.',ePhoto:'This photo format is not supported here. Try JPG or PNG.',eType:'Choose a photo or a video.',eBig:'This photo is too large. Use one under 40 MB.',eVidBig:'This video is too large. Use one under 500 MB.',eVidLong:'This video is too long. Use one under 10 minutes.',eHeic:'This browser can’t open HEIC photos. Choose a JPG photo.',vMax:'Up to 60 seconds of the video is used. Choose the start below.',eGif:'GIF could not be made in this browser.',eRec:'Video is not supported in this browser.',eRecFail:'Recording failed. Please try again.',upd:'A new version is available.',reload:'Reload',wCompat:'This browser saves a video format that iPhone and Instagram may not play. For best results, use Safari or Chrome on your phone.',eSave:'Could not save here. Press and hold the result to save it.',
  nextT:'Now set it as your profile picture',challenge:'Challenge a friend',share:'I put the Kurdistan flag on my profile picture. Join the challenge:',copied:'Link copied',count:'{n} profiles framed',
  storyTitle:'I put the Kurdistan flag on my profile',storyCta:'Make yours',
  a_play:'Play',a_pause:'Pause',a_sound:'Sound on or off',a_cmp:'Hold to see the original',a_crop:'Round or square preview',a_undo:'Undo',a_redo:'Redo',redone:'Redone',fit:'Fit photo',a_stage:'Photo. Arrow keys move it, plus and minus zoom, 0 fits it.',a_lang:'Language',
  s_flagday:'Flag Day',s_newroz:'Newroz',s_ring:'Ring',s_rings:'Stripes',s_arc:'Arc',s_sun:'Sun',s_wave:'Wave',s_flag:'Flag',s_sash:'Sash',s_corner:'Corner',
  flagDay:'Kurdistan Flag Day',newroz:'Happy Newroz',texts:['بژی کوردستان','BIJÎ KURDISTAN','Kurdistan']},
 ckb:{title:'چوارچێوەی ئاڵای کوردستان',install:'دابەزاندنی ئەپ',installT:'دامەزراندن لەسەر ئایفۆن',ios1:'لە Safari دوگمەی هاوبەشکردن (Share) دابگرە.',ios2:'«Add to Home Screen» هەڵبژێرە، پاشان Add دابگرە.',iosApp:'سەرەتا ئەم پەڕەیە لە Safari بکەرەوە (مێنیوی ••• ← Open in browser).',gotIt:'تێگەیشتم',add:'وێنە یان ڤیدیۆکەت زیاد بکە',upload:'وێنە یان ڤیدیۆ هەڵبژێرە',change:'گۆڕینی وێنە یان ڤیدیۆ',frame:'چوارچێوە',adjust:'ڕێکخستن',text:'نووسین',animate:'جووڵە',alpha:'ڕوونی ئاڵا',size:'قەبارەی چوارچێوە',zoom:'نزیککردنەوە',speed:'خێرایی',start:'دەستپێک',length:'درێژی',enhance:'جوانکردنی وێنە',reset:'گەڕاندنەوەی ڕێکخستنەکان',showText:'پیشاندانی نووسین',picture:'وێنە',story:'ستۆری',video:'ڤیدیۆ',save:'پاشەکەوتکردن',close:'داخستن',cancel:'هەڵوەشاندنەوە',footer:'وێنە و ڤیدیۆکانت هەرگیز ئامێرەکەت جێناهێڵن.',privacy:'تایبەتمەندی',privacy1:'وێنە و ڤیدیۆکانت هەرگیز ئامێرەکەت بەجێناهێڵن. هەموو شتێک لە وێبگەڕەکەتدا دروست دەکرێت.',privacy2:'سەردان و وێنە پاشەکەوتکراوەکان بە GoatCounter دەژمێرین، بەبێ کووکی یان زانیاری کەسی.',privacy3:'ڕێکخستنەکانت، وەک زمان، تەنها لەسەر ئەم ئامێرە پاشەکەوت دەکرێن.',
  nPic:'وێنە: 1080 × 1080 بۆ هەموو پرۆفایلێک. ستۆری: پۆستێکی 1080 × 1920 بۆ بانگهێشتکردنی هاوڕێیان. بۆ GIF و ڤیدیۆ، جووڵە چالاک بکە.',nAnim:'GIF و ڤیدیۆ جووڵەکە دووبارە دەکەنەوە. وێنەی پرۆفایل دەبێت جێگیر بێت: «وێنە» بەکاربهێنە.',nVid:'ڤیدیۆ: کلیپەکەت لەگەڵ ئاڵا، تا 60 چرکە، لەگەڵ دەنگ.',
  rPic:'ئامادەیە بۆ وێنەی پرۆفایل.',rStory:'لە ستۆرییەکەتدا بڵاوی بکەرەوە بۆ بانگهێشتکردنی هاوڕێیان.',rGif:'GIF ی جووڵاو بۆ پۆست، ستۆری و چات. وێنەی پرۆفایل دەبێت جێگیر بێت.',rVid:'بۆ ستۆری، ڕیلز، ستاتوسی واتسئاپ و ڤیدیۆی پرۆفایلی فەیسبووک.',
  recording:'تۆمارکردن…',recClip:'کلیپەکەت لە کاتی ڕاستەقینەدا تۆمار دەکرێت…',saved:'پاشەکەوت کرا',resetDone:'ڕێکخستنەکان گەڕێندرانەوە',undone:'گەڕایەوە',face:'ڕووخسار ناوەند کرا',faceOff:'ناوەندکردنی خۆکاری ڕووخسار بەبێ ئینتەرنێت بەردەست نییە.',faceErr:'ناوەندکردنی خۆکاری ڕووخسار ئێستا بەردەست نییە.',finding:'گەڕان بۆ ڕووخسار…',
  eVideo:'ئەم جۆرە ڤیدیۆیە لێرە پشتگیری ناکرێت.',ePhoto:'ئەم جۆرە وێنەیە پشتگیری ناکرێت. JPG یان PNG تاقی بکەرەوە.',eType:'وێنە یان ڤیدیۆیەک هەڵبژێرە.',eBig:'ئەم وێنەیە زۆر گەورەیە. وێنەیەکی کەمتر لە 40 MB بەکاربهێنە.',eVidBig:'ئەم ڤیدیۆیە زۆر گەورەیە. ڤیدیۆیەکی کەمتر لە 500 MB بەکاربهێنە.',eVidLong:'ئەم ڤیدیۆیە زۆر درێژە. ڤیدیۆیەکی کەمتر لە 10 خولەک بەکاربهێنە.',eHeic:'ئەم وێبگەڕە ناتوانێت وێنەی HEIC بکاتەوە. وێنەیەکی JPG هەڵبژێرە.',vMax:'تەنها 60 چرکە لە ڤیدیۆکە بەکاردێت. سەرەتاکەی لە خوارەوە هەڵبژێرە.',eGif:'لەم وێبگەڕەدا GIF دروست نەکرا.',eRec:'ڤیدیۆ لەم وێبگەڕەدا پشتگیری ناکرێت.',eRecFail:'تۆمارکردن سەرکەوتوو نەبوو. دووبارە هەوڵ بدەرەوە.',upd:'وەشانێکی نوێ بەردەستە.',reload:'نوێکردنەوە',wCompat:'ئەم وێبگەڕە ڤیدیۆ بە جۆرێک پاشەکەوت دەکات کە لەوانەیە ئایفۆن و ئینستاگرام لێی نەدەن. باشترە Safari یان Chrome لە مۆبایلەکەت بەکاربهێنیت.',eSave:'لێرە پاشەکەوت نەکرا. پەنجە لەسەر ئەنجامەکە ڕابگرە بۆ پاشەکەوتکردن.',
  nextT:'ئێستا بیکە بە وێنەی پرۆفایلەکەت',challenge:'هاوڕێیەک بانگهێشت بکە',share:'ئاڵای کوردستانم خستە سەر وێنەی پرۆفایلەکەم. تۆش بەشداری بکە:',copied:'بەستەر کۆپی کرا',count:'{n} پرۆفایل ئاڵای لەسەر دانرا',
  storyTitle:'ئاڵای کوردستانم خستە سەر پرۆفایلەکەم',storyCta:'هی خۆت دروست بکە',
  a_play:'لێدان',a_pause:'وەستان',a_sound:'دەنگ',a_cmp:'ڕایبگرە بۆ بینینی وێنەی ئەسڵی',a_crop:'بازنە یان چوارگۆشە',a_undo:'گەڕانەوە',a_redo:'دووبارەکردنەوە',redone:'دووبارە کرایەوە',fit:'گونجاندنی وێنە',a_stage:'وێنە. کلیلەکانی تیر دەیجوڵێنن، کۆ و کەم گەورە و بچووکی دەکەن، 0 دەیگونجێنێت.',a_lang:'زمان',
  s_flagday:'ڕۆژی ئاڵا',s_newroz:'نەورۆز',s_ring:'ئەڵقە',s_rings:'هێڵەکان',s_arc:'کەوان',s_sun:'خۆر',s_wave:'شەپۆل',s_flag:'ئاڵا',s_sash:'پشتێن',s_corner:'گۆشە',
  flagDay:'ڕۆژی ئاڵای کوردستان',newroz:'نەورۆزتان پیرۆز',texts:['بژی کوردستان','ئاڵای کوردستان','کوردستان']},
 bdn:{title:'چوارچوڤێ ئالایا کوردستانێ',install:'ئەپێ دابەزینە',installT:'دامەزراندن ل سەر ئایفۆنێ',ios1:'ل Safari دوگمەیا پارڤەکرنێ (Share) بکرتینە.',ios2:'«Add to Home Screen» هەلبژێرە، پاشان Add بکرتینە.',iosApp:'دەستپێکێ ئەڤێ پەرێ ل Safari ڤەکە (مێنیویا ••• ← Open in browser).',gotIt:'تێگەهشتم',add:'وێنە یان ڤیدیۆیا خۆ زێدە بکە',upload:'وێنە یان ڤیدیۆیەکێ هەلبژێرە',change:'وێنە یان ڤیدیۆیێ بگوهۆڕە',frame:'چوارچوڤە',adjust:'رێکخستن',text:'نڤیسین',animate:'لڤین',alpha:'رۆهنیا ئالایێ',size:'مەزناهیا چوارچوڤێ',zoom:'نێزیککرن',speed:'لەز',start:'دەستپێک',length:'درێژاهی',enhance:'جوانکرنا وێنەی',reset:'زڤڕاندنا رێکخستنان',showText:'نڤیسینێ نیشان بدە',picture:'وێنە',story:'ستۆری',video:'ڤیدیۆ',save:'پاشەکەفت بکە',close:'دابخە',cancel:'هەلوەشینە',footer:'وێنە و ڤیدیۆیێن تە چ جاران ژ ئامیرێ تە دەرناکەڤن.',privacy:'تایبەتمەندی',privacy1:'وێنە و ڤیدیۆیێن تە چ جاران ئامێرێ تە ناهێلن. هەمی تشت د وێبگەڕا تە دا دهێتە دروستکرن.',privacy2:'ئەم سەرەدان و وێنێن پاشەکەفتکری ب GoatCounter دهژمێرین، بێ کووکی و زانیاریێن کەسی.',privacy3:'ڕێکخستنێن تە، وەکی زمانی، تنێ ل سەر ڤی ئامێری دهێنە پاشەکەفتکرن.',
  nPic:'وێنە: 1080 × 1080 بۆ هەمی پرۆفایلان. ستۆری: پۆستەکا 1080 × 1920 بۆ داخوازکرنا هەڤالان. بۆ GIF و ڤیدیۆ، لڤینێ چالاک بکە.',nAnim:'GIF و ڤیدیۆ لڤینێ دووبارە دکەن. وێنێ پرۆفایلێ دڤێت جێگیر بیت: «وێنە» بکاربینە.',nVid:'ڤیدیۆ: کلیپێ تە دگەل ئالایێ، هەتا 60 چرکە، دگەل دەنگی.',
  rPic:'بۆ وێنێ پرۆفایلێ یێ ئامادەیە.',rStory:'د ستۆریا خۆ دا بەلاڤ بکە دا هەڤالێن خۆ داخواز بکەی.',rGif:'GIF یا لڤۆک بۆ پۆست، ستۆری و چاتان. وێنێ پرۆفایلێ دڤێت جێگیر بیت.',rVid:'بۆ ستۆری، ریلز، ستاتوسێ واتسئاپێ و ڤیدیۆیا پرۆفایلا فەیسبووکێ.',
  recording:'تۆمار دبیت…',recClip:'کلیپێ تە د دەمێ راستەقینە دا تۆمار دبیت…',saved:'هاتە پاشەکەفتکرن',resetDone:'رێکخستن هاتنە زڤڕاندن',undone:'زڤڕی',face:'سەروچاڤ هاتە ناڤەندکرن',faceOff:'ناڤەندکرنا سەروچاڤان ب خۆکاری بێ ئینتەرنێت بەردەست نینە.',faceErr:'ناڤەندکرنا سەروچاڤان ب خۆکاری نوکە بەردەست نینە.',finding:'لێگەریان ل سەروچاڤان…',
  eVideo:'ئەڤ جۆرێ ڤیدیۆیێ ل ڤێرە پشتەڤانی ناکەت.',ePhoto:'ئەڤ جۆرێ وێنەی پشتەڤانی ناکەت. JPG یان PNG تاقی بکە.',eType:'وێنەیەکێ یان ڤیدیۆیەکێ هەلبژێرە.',eBig:'ئەڤ وێنە گەلەک مەزنە. وێنەیەکێ کێمتر ژ 40 MB بکاربینە.',eVidBig:'ئەڤ ڤیدیۆ گەلەک مەزنە. ڤیدیۆیەکێ کێمتر ژ 500 MB بکاربینە.',eVidLong:'ئەڤ ڤیدیۆ گەلەک درێژە. ڤیدیۆیەکێ کێمتر ژ 10 خولەکان بکاربینە.',eHeic:'ئەڤ وێبگەڕە نەشێت وێنێن HEIC ڤەکەت. وێنەیەکێ JPG هەلبژێرە.',vMax:'تنێ 60 چرکە ژ ڤیدیۆیێ دێ هێنە بکارئینان. دەستپێکێ ل خوارێ هەلبژێرە.',eGif:'د ڤێ وێبگەرێ دا GIF نەهاتە چێکرن.',eRec:'ڤیدیۆ د ڤێ وێبگەرێ دا پشتەڤانی ناکەت.',eRecFail:'تۆمارکرن سەرنەکەفت. دووبارە هەول بدە.',upd:'وەشانەکا نوی بەردەستە.',reload:'نویکرن',wCompat:'ئەڤ وێبگەڕە ڤیدیۆیێ ب جۆرەکێ پاشەکەفت دکەت کو بەلکی ئایفۆن و ئینستاگرام لێ نەدەن. باشترە Safari یان Chrome ل مۆبایلا خۆ بکاربینی.',eSave:'ل ڤێرە پاشەکەفت نەبوو. تبلا خۆ ل سەر ئەنجامی بگرە دا پاشەکەفت بکەی.',
  nextT:'نوکە بکە وێنێ پرۆفایلا خۆ',challenge:'هەڤالەکی داخواز بکە',share:'من ئالایا کوردستانێ دانا سەر وێنێ پرۆفایلا خۆ. تو ژی بەشداربە:',copied:'لینک هاتە کۆپیکرن',count:'{n} پرۆفایل ب ئالایێ هاتنە خەملاندن',
  storyTitle:'من ئالایا کوردستانێ دانا سەر پرۆفایلا خۆ',storyCta:'یا خۆ چێکە',
  a_play:'لێدان',a_pause:'راوەستان',a_sound:'دەنگ',a_cmp:'بگرە دا وێنێ ئەسلی ببینی',a_crop:'بازنە یان چارگۆشە',a_undo:'زڤڕاندن',a_redo:'دووبارەکرن',redone:'هاتە دووبارەکرن',fit:'گونجاندنا وێنەی',a_stage:'وێنە. کلیلێن تیرێ وی دلڤینن، کۆ و کێم مەزن و بچویک دکەن، 0 وی دگونجینیت.',a_lang:'زمان',
  s_flagday:'رۆژا ئالایێ',s_newroz:'نەورۆز',s_ring:'ئەلقە',s_rings:'خەت',s_arc:'کەڤان',s_sun:'رۆژ',s_wave:'پێل',s_flag:'ئالا',s_sash:'پشتێن',s_corner:'قۆژبن',
  flagDay:'رۆژا ئالایا کوردستانێ',newroz:'نەورۆز پیرۆز بیت',texts:['بژی کوردستان','ئالایا کوردستانێ','کوردستان']},
 ar:{title:'إطار علم كوردستان',install:'تثبيت التطبيق',installT:'التثبيت على آيفون',ios1:'اضغط زر المشاركة (Share) في شريط Safari.',ios2:'اختر «إضافة إلى الشاشة الرئيسية»، ثم اضغط إضافة.',iosApp:'افتح هذه الصفحة في Safari أولاً (القائمة ••• ← فتح في المتصفح).',gotIt:'حسنًا',add:'أضف صورتك أو الفيديو',upload:'اختر صورة أو فيديو',change:'تغيير الصورة أو الفيديو',frame:'الإطار',adjust:'تعديل',text:'النص',animate:'تحريك',alpha:'وضوح العلم',size:'حجم الإطار',zoom:'تكبير',speed:'السرعة',start:'البداية',length:'المدة',enhance:'تحسين الصورة',reset:'إعادة الضبط',showText:'إظهار النص',picture:'صورة',story:'ستوري',video:'فيديو',save:'حفظ',close:'إغلاق',cancel:'إلغاء',footer:'صورك ومقاطعك لا تغادر جهازك أبداً.',privacy:'الخصوصية',privacy1:'صورك ومقاطع الفيديو لا تغادر جهازك أبدًا. كل شيء يُصنع داخل متصفحك.',privacy2:'نحصي الزيارات والصور المحفوظة باستخدام GoatCounter، دون ملفات تعريف الارتباط أو بيانات شخصية.',privacy3:'تُحفظ إعداداتك، مثل اللغة، على هذا الجهاز فقط.',
  nPic:'صورة: 1080 × 1080 لأي حساب. ستوري: منشور 1080 × 1920 لدعوة أصدقائك. فعّل التحريك للحصول على GIF وفيديو.',nAnim:'يكرر GIF والفيديو الحركة. صورة الحساب يجب أن تكون ثابتة: استخدم «صورة».',nVid:'فيديو: مقطعك مع العلم، حتى 60 ثانية، مع الصوت.',
  rPic:'جاهزة لصورة حسابك.',rStory:'انشرها في الستوري لدعوة أصدقائك.',rGif:'صورة GIF متحركة للمنشورات والستوري والمحادثات. صورة الحساب يجب أن تكون ثابتة.',rVid:'للستوري والريلز وحالة واتساب وفيديو الملف الشخصي على فيسبوك.',
  recording:'جارٍ التسجيل…',recClip:'يتم تسجيل مقطعك في الوقت الحقيقي…',saved:'تم الحفظ',resetDone:'تمت إعادة الضبط',undone:'تم التراجع',face:'تم توسيط الوجه',faceOff:'توسيط الوجه التلقائي غير متاح دون اتصال.',faceErr:'توسيط الوجه التلقائي غير متاح حاليًا.',finding:'جارٍ البحث عن الوجه…',
  eVideo:'صيغة الفيديو هذه غير مدعومة هنا.',ePhoto:'صيغة الصورة هذه غير مدعومة. جرّب JPG أو PNG.',eType:'اختر صورة أو فيديو.',eBig:'هذه الصورة كبيرة جدًا. استخدم صورة أصغر من 40 ميغابايت.',eVidBig:'هذا الفيديو كبير جدًا. استخدم فيديو أصغر من 500 ميغابايت.',eVidLong:'هذا الفيديو طويل جدًا. استخدم فيديو أقصر من 10 دقائق.',eHeic:'هذا المتصفح لا يفتح صور HEIC. اختر صورة JPG.',vMax:'يُستخدم 60 ثانية فقط من الفيديو. اختر البداية أدناه.',eGif:'تعذّر إنشاء GIF في هذا المتصفح.',eRec:'الفيديو غير مدعوم في هذا المتصفح.',eRecFail:'فشل التسجيل. حاول مرة أخرى.',upd:'يتوفر إصدار جديد.',reload:'إعادة التحميل',wCompat:'يحفظ هذا المتصفح الفيديو بصيغة قد لا يشغّلها آيفون وإنستغرام. للحصول على أفضل نتيجة استخدم Safari أو Chrome على هاتفك.',eSave:'تعذّر الحفظ هنا. اضغط مطولاً على النتيجة لحفظها.',
  nextT:'الآن اجعلها صورة حسابك',challenge:'تحدَّ صديقاً',share:'وضعتُ علم كوردستان على صورة حسابي. شارك في التحدي:',copied:'تم نسخ الرابط',count:'{n} صورة بإطار العلم',
  storyTitle:'وضعتُ علم كوردستان على صورتي',storyCta:'اصنع صورتك',
  a_play:'تشغيل',a_pause:'إيقاف مؤقت',a_sound:'الصوت',a_cmp:'اضغط مطولاً لرؤية الأصل',a_crop:'دائرة أو مربع',a_undo:'تراجع',a_redo:'إعادة',redone:'تمت الإعادة',fit:'ملاءمة الصورة',a_stage:'الصورة. تحرّكها مفاتيح الأسهم، ويكبّرها ويصغّرها + و −، ويعيدها 0 إلى الوضع الملائم.',a_lang:'اللغة',
  s_flagday:'يوم العلم',s_newroz:'نوروز',s_ring:'حلقة',s_rings:'خطوط',s_arc:'قوس',s_sun:'شمس',s_wave:'موجة',s_flag:'علم',s_sash:'وشاح',s_corner:'زاوية',
  flagDay:'يوم علم كوردستان',newroz:'نوروز سعيد',texts:['بژی کوردستان','عاش كوردستان','كوردستان']}
};
let L='en';
const t=k=>(T[L]&&T[L][k])!=null?T[L][k]:T.en[k];
const tx=t;

const STYLES=['flagday','newroz','ring','rings','arc','sun','wave','flag','sash','corner'];
const SPECIAL=new Set(['flagday','newroz']);
const DEF={zoom:1,ox:0,oy:0,size:10,alpha:100};
const st={enhance:false,style:'',media:null,kind:'',zoom:1,ox:0,oy:0,size:10,alpha:100,speed:100,t:.2,anim:false,useText:true,text:'',compare:false,muted:true,vStart:0,vLen:15,moved:false};
const store={get(){try{return JSON.parse(localStorage.getItem('kff')||'{}')}catch(e){return {}}},set(){try{localStorage.setItem('kff',JSON.stringify({enhance:st.enhance,style:st.style,size:st.size,alpha:st.alpha,speed:st.speed,anim:st.anim,useText:st.useText,text:st.text,lang:L}))}catch(e){}}};
const saved=store.get();for(const k of ['style','size','alpha','speed','anim','useText','text','enhance'])if(k in saved)st[k]=saved[k];
function detectLang(){if(saved.lang==='kmr')return 'bdn';if(saved.lang&&T[saved.lang])return saved.lang;for(const l of navigator.languages||[navigator.language||'']){const x=l.toLowerCase();if(x.startsWith('ckb'))return 'ckb';if(x.startsWith('ku')||x.startsWith('kmr'))return 'bdn';if(x.startsWith('ar'))return 'ar';if(x.startsWith('fa'))return 'ckb';if(x.startsWith('en'))return 'en'}return 'en'}
function seasonal(){const d=new Date(),m=d.getMonth()+1,day=d.getDate();if(m===12&&day<=24)return 'flagday';if(m===3&&day>=10&&day<=25)return 'newroz';return 'ring'}
if(!st.style)st.style=seasonal();

$('rays').innerHTML=Array.from({length:21},(_,i)=>`<polygon points="32,15 33.6,24 30.4,24" transform="rotate(${i*360/21} 32 32)"/>`).join('');

/* drawing */
function drawSun(c,x,y,r,rot=0){
 c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=C.gold;c.beginPath();
 for(let i=0;i<42;i++){const a=-Math.PI/2+i*Math.PI/21,rr=i%2?r*.62:r;c.lineTo(rr*Math.cos(a),rr*Math.sin(a))}
 c.closePath();c.fill();c.beginPath();c.arc(0,0,r*.56,0,TAU);c.fill();c.restore();
}
function stripes(c,x,y,w,h){c.fillStyle=C.red;c.fillRect(x,y,w,h/3+1);c.fillStyle=C.white;c.fillRect(x,y+h/3,w,h/3+1);c.fillStyle=C.green;c.fillRect(x,y+2*h/3,w,h/3)}
function font(px,w=800){return `${w} ${px}px Rubik,Vazirmatn,system-ui,sans-serif`}
const fc=new Map();
function flagCanvas(w,h,text){
 const k=w+'|'+h+'|'+text;if(fc.has(k))return fc.get(k);
 const o=document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d');
 stripes(c,0,0,w,h);
 if(text){drawSun(c,w*.5,h*.5,h*.19);let fs=h/3*.5;c.font=font(fs);const m=c.measureText(text).width;if(m>w*.8){fs*=w*.8/m;c.font=font(fs)}c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h*5/6)}
 else drawSun(c,w*.5,h*.5,h*.22);
 fc.set(k,o);if(fc.size>8)fc.delete(fc.keys().next().value);return o;
}
function ripple(c,F,cx,cy,ang,amp,T,waves){
 const w=F.width,h=F.height,col=Math.max(2,Math.round(w/320));
 let fill=null;c.save();c.translate(cx,cy);c.rotate(ang);
 for(let x=0;x<w;x+=col){
  const ph=x/w*Math.PI*waves-T*TAU,dy=Math.sin(ph)*amp*(.35+.65*x/w),sh=Math.cos(ph);
  c.drawImage(F,x,0,col,h,x-w/2,dy-h/2,col+1,h);
  const lit=sh>0;if(lit!==fill){fill=lit;c.fillStyle=lit?'#fff':'#000'}
  c.globalAlpha=Math.round(+(lit?sh*.14:-sh*.2).toFixed(3)*255)/255;c.fillRect(x-w/2,dy-h/2,col+1,h);c.globalAlpha=1;
 }
 c.restore();
}
function sample(c,s){
 const g=c.createLinearGradient(0,0,0,s);g.addColorStop(0,'#d7e5ef');g.addColorStop(1,'#a7c0d3');c.fillStyle=g;c.fillRect(0,0,s,s);
 c.fillStyle='#6f8291';c.beginPath();c.ellipse(s*.5,s*1.04,s*.38,s*.4,0,Math.PI,0);c.fill();
 c.fillStyle='#d9ad8b';c.beginPath();c.ellipse(s*.5,s*.43,s*.15,s*.185,0,0,TAU);c.fill();
 c.fillStyle='#2f241e';c.beginPath();c.ellipse(s*.5,s*.33,s*.165,s*.12,0,Math.PI*.95,Math.PI*2.05);c.fill();
}
function dims(){const m=st.media;return m?[m.videoWidth||m.naturalWidth||m.width||0,m.videoHeight||m.naturalHeight||m.height||0]:[0,0]}
function photo(c,s){
 const [mw,mh]=dims();
 if(!mw){sample(c,s);return}
 const k=Math.max(s/mw,s/mh)*st.zoom,w=mw*k,h=mh*k;
 if(st.enhance&&FILTER)c.filter='brightness(1.05) contrast(1.08) saturate(1.2)';
 c.drawImage(st.media,(s-w)/2+st.ox*s,(s-h)/2+st.oy*s,w,h);
 if(FILTER)c.filter='none';
}
const FILTER='filter' in CanvasRenderingContext2D.prototype;
/* Small LRU caches for drawn text; cleared when a font finishes loading. */
const strips=new Map(),arcs=new Map();
function cached(m,k,make,max){let v=m.get(k);if(v){m.delete(k);m.set(k,v);return v}v=make();m.set(k,v);if(m.size>max)m.delete(m.keys().next().value);return v}
function textStrip(fs,text,col,stroke){return cached(strips,[fs,text,col,stroke].join('|'),()=>makeStrip(fs,text,col,stroke),24)}
function makeStrip(fs,text,col,stroke){
 const o=document.createElement('canvas'),oc=o.getContext('2d');oc.font=font(fs);
 o.width=Math.ceil(oc.measureText(text).width+fs);o.height=Math.ceil(fs*1.6);oc.font=font(fs);oc.textAlign='center';oc.textBaseline='middle';
 if(stroke){oc.lineJoin='round';oc.lineWidth=fs*.22;oc.strokeStyle=stroke;oc.strokeText(text,o.width/2,o.height/2)}
 oc.fillStyle=col;oc.fillText(text,o.width/2,o.height/2);return o;
}
/* Text along a circle, drawn as thin slices of a flat strip. The result is cached as one small canvas, so animation frames draw it with a single call. */
function arcText(c,s,rad,fs,text,col,stroke,top){
 if(!text)return;
 const cpu=!!(c.getContextAttributes&&c.getContextAttributes().willReadFrequently);
 const a=cached(arcs,[s,rad,fs,text,col,stroke,top,cpu].join('|'),()=>makeArc(s,rad,fs,text,col,stroke,top,cpu),12);
 c.drawImage(a.o,a.x,a.y);
}
function makeArc(s,rad,fs,text,col,stroke,top,cpu){
 let o=textStrip(fs,text,col,stroke);const max=Math.PI*rad*.88;
 if(o.width>max)o=textStrip(fs*max/o.width,text,col,stroke);
 const th=o.height,step=2,R=s/2,hd=Math.hypot(step/2+.3,th/2)+1,sl=[];
 let x0=s,y0=s,x1=0,y1=0;
 for(let x=0;x<o.width;x+=step){
  const a=top?-Math.PI/2-o.width/rad/2+(x+step/2)/rad:Math.PI/2+o.width/rad/2-(x+step/2)/rad,px=R+rad*Math.cos(a),py=R+rad*Math.sin(a);
  sl.push([x,a,px,py]);x0=Math.min(x0,px-hd);y0=Math.min(y0,py-hd);x1=Math.max(x1,px+hd);y1=Math.max(y1,py+hd);
 }
 x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(s,Math.ceil(x1));y1=Math.min(s,Math.ceil(y1));
 const out=document.createElement('canvas');out.width=Math.max(1,x1-x0);out.height=Math.max(1,y1-y0);
 const c=out.getContext('2d',cpu?{willReadFrequently:true}:undefined);
 for(const [x,a,px,py] of sl){c.save();c.translate(px-x0,py-y0);c.rotate(top?a+Math.PI/2:a-Math.PI/2);c.drawImage(o,x,0,step,th,-step/2-.3,-th/2,step+.6,th);c.restore()}
 return {o:out,x:x0,y:y0};
}
function flatText(c,x,y,fs,text,maxW){
 c.save();c.font=font(fs);const m=c.measureText(text).width;if(m>maxW)c.font=font(fs*maxW/m);
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=fs*.2;c.strokeStyle='rgba(0,0,0,.35)';c.strokeText(text,x,y);c.fillStyle='#fff';c.fillText(text,x,y);c.restore();
}
function annulus(c,R,r1,r2){c.beginPath();c.arc(R,R,r2,0,TAU);c.moveTo(R+r1,R);c.arc(R,R,r1,TAU,0,true);c.closePath()}
function corners(c,s){const R=s/2;c.beginPath();c.rect(0,0,s,s);c.moveTo(R+R,R);c.arc(R,R,R,TAU,0,true);c.fillStyle='#fff';c.fill('evenodd')}
function medal(c,x,y,r,ring){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle='#fff';c.fill();c.lineWidth=r*.12;c.strokeStyle=ring;c.stroke()}
function pill(c,s,rad,fs,txt,w,col){c.font=font(fs);const span=Math.min(c.measureText(txt).width/rad+fs*1.4/rad,Math.PI*.9);c.beginPath();c.arc(s/2,s/2,rad,Math.PI/2-span/2,Math.PI/2+span/2);c.lineWidth=w;c.lineCap='round';c.strokeStyle=col;c.stroke();arcText(c,s,rad,fs,txt,'#fff')}
function frame(c,s,style,T,txt){
 const R=s/2,t=s*st.size/100,spin=T*TAU/21;
 if(style==='flagday'){
  const w=t*1.25;corners(c,s);c.save();annulus(c,R,R-w,R);c.clip();stripes(c,0,0,s,s);c.restore();
  arcText(c,s,R-w/2,w*.36,tx('flagDay'),'#fff','rgba(0,0,0,.5)',true);
  arcText(c,s,R-w/2,w*.4,txt,'#fff');
  const r=Math.max(w*.62,s*.06);
  const mx=Math.min(R-w/2,R-r*1.06-s*.012);
  medal(c,R+mx,R,r,C.red);c.fillStyle=C.red;c.font=font(r*.9);c.textAlign='center';c.textBaseline='middle';c.fillText('17',R+mx,R+r*.04);
  medal(c,R-mx,R,r,C.green);drawSun(c,R-mx,R,r*.78,spin*3);
 }else if(style==='newroz'){
  corners(c,s);annulus(c,R,R-t,R);c.fillStyle='#2a0d05';c.fill();
  const g=c.createRadialGradient(R,R,R-t,R,R,R);g.addColorStop(0,C.red);g.addColorStop(.55,'#ff7a00');g.addColorStop(1,C.gold);c.fillStyle=g;
  const N=42;for(let i=0;i<N;i++){const a=i*TAU/N,hw=TAU/N*.62,ri=R-t,ro=R-t+t*(.62+.3*Math.sin(T*TAU*2+i*1.7)+.08*Math.sin(i*2.3));
   const p=(r,an)=>[R+r*Math.cos(an),R+r*Math.sin(an)];const [x1,y1]=p(ri,a-hw),[x2,y2]=p(ri,a+hw),[xt,yt]=p(ro,a+.05*Math.sin(T*TAU+i)),[cx1,cy1]=p(ri+(ro-ri)*.55,a-hw*.9),[cx2,cy2]=p(ri+(ro-ri)*.55,a+hw*.9);
   c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo(cx1,cy1,xt,yt);c.quadraticCurveTo(cx2,cy2,x2,y2);c.closePath();c.fill()}
  annulus(c,R,R-t,R-t*.88);c.fillStyle=C.green;c.fill();
  arcText(c,s,R-t*.5,t*.4,tx('newroz'),'#fff','rgba(0,0,0,.6)',true);
  if(txt)pill(c,s,R-t*.55,t*.42,txt,t*.7,C.green);
 }else if(style==='ring'){
  corners(c,s);c.save();annulus(c,R,R-t,R);c.clip();stripes(c,0,0,s,s);c.restore();
  arcText(c,s,R-t/2,t*.46,txt,'#fff');
  const br=Math.max(t*1.05,s*.075),a=-Math.PI/4,bd=Math.min(R-t/2,R-br-s*.012),bx=R+bd*Math.cos(a),by=R+bd*Math.sin(a);
  c.beginPath();c.arc(bx,by,br,0,TAU);c.fillStyle='#fff';c.fill();c.lineWidth=s*.007;c.strokeStyle=C.red;c.stroke();drawSun(c,bx,by,br*.78,spin*3);
 }else if(style==='rings'){
  corners(c,s);
  /** @type {[string,number,number][]} */([[C.red,R-t/3,R],[C.white,R-2*t/3,R-t/3],[C.green,R-t,R-2*t/3]]).forEach(([col,a,b])=>{annulus(c,R,a,b+.5);c.fillStyle=col;c.fill()});
  arcText(c,s,R-t/2,t*.42,txt,'#fff','rgba(0,0,0,.55)');
  const br=Math.max(t*.9,s*.06),by=Math.max(t/2,br+s*.012);c.beginPath();c.arc(R,by,br,0,TAU);c.fillStyle='#fff';c.fill();drawSun(c,R,by,br*.8,spin*3);
 }else if(style==='arc'){
  const bw=t*1.5,rc=R-bw/2-s*.012,a0=Math.PI*.06,a1=Math.PI*.94;
  c.lineCap='butt';
  [[C.green,rc+bw/3],[C.white,rc],[C.red,rc-bw/3]].forEach(([col,r])=>{c.beginPath();c.arc(R,R,r,a0,a1);c.lineWidth=bw/3+1;c.strokeStyle=col;c.stroke()});
  if(txt)arcText(c,s,rc,bw*.22,txt,'#1d6b33');
  [a0,a1].forEach(a=>{const x=R+rc*Math.cos(a),y=R+rc*Math.sin(a),r=bw*.62;medal(c,x,y,r,C.green);drawSun(c,x,y,r*.8,spin*3)});
 }else if(style==='sun'){
  corners(c,s);annulus(c,R,R-t,R);c.fillStyle='#fff';c.fill();
  c.fillStyle=C.gold;
  for(let i=0;i<21;i++){const a=i*TAU/21+spin,hw=Math.PI/21*.55,ri=R-t,ro=R-t*.14;c.beginPath();c.moveTo(R+ri*Math.cos(a-hw),R+ri*Math.sin(a-hw));c.lineTo(R+ro*Math.cos(a),R+ro*Math.sin(a));c.lineTo(R+ri*Math.cos(a+hw),R+ri*Math.sin(a+hw));c.fill()}
  annulus(c,R,R-t*.14,R);c.fillStyle=C.red;c.fill();
  annulus(c,R,R-t,R-t*.86);c.fillStyle=C.green;c.fill();
  if(txt)pill(c,s,R-t*.55,t*.44,txt,t*.7,C.green);
 }else if(style==='wave'){
  const h=s*(.16+st.size/100*1.15),y0=s-h,k=Math.sin(T*TAU)*h*.14,k2=Math.cos(T*TAU)*h*.14;
  c.save();c.beginPath();c.moveTo(0,y0+h*.25+k2*.5);c.bezierCurveTo(s*.3,y0-h*.15+k,s*.6,y0+h*.45-k,s,y0+k2*.5);c.lineTo(s,s);c.lineTo(0,s);c.closePath();c.clip();
  c.translate(0,y0-h*.2);c.fillStyle=C.red;c.fillRect(0,0,s,h*.42);c.fillStyle=C.white;c.fillRect(0,h*.42,s,h*.3);c.fillStyle=C.green;c.fillRect(0,h*.72,s,h*.6);
  drawSun(c,s*.72,h*.57,h*.13,spin*3);c.restore();
  if(txt)flatText(c,R,s-h*.19,Math.min(s*.045,h*.16),txt,s*.62);
 }else if(style==='flag'){
  const h=Math.round(s*(.26+st.size/100*1.1)),F=flagCanvas(Math.round(s*1.12),h,txt);
  ripple(c,F,R,s-h*.56,0,h*.09,T,3);
 }else if(style==='sash'){
  const h=Math.round(s*(.12+st.size/100*.9)),F=flagCanvas(Math.round(s*1.1),h,txt);
  ripple(c,F,R+R*.6*Math.SQRT1_2,R+R*.6*Math.SQRT1_2,-Math.PI/4,h*.07,T,2.4);
 }else if(style==='corner'){
  const fw=s*(.26+st.size/100*1.1),fh=fw*.66,px=s*.2,py=s*.86,top=py-fw*1.15;
  c.fillStyle='#c9cdd1';c.fillRect(px-s*.007,top,s*.014,py-top+s*.2);c.beginPath();c.arc(px,top,s*.016,0,TAU);c.fillStyle=C.gold;c.fill();
  ripple(c,flagCanvas(Math.round(fw),Math.round(fh),''),px+fw/2,top+fh/2+s*.012,0,fh*.06,T,2);
  if(txt)flatText(c,R+s*.12,s*.86,s*.045,txt,s*.5);
 }
}
const layers=new Map();
/* cpu: a layer for a CPU-backed target (GIF frames), so compositing doesn't force a GPU read-back each frame */
function layer(s,cpu){const k=cpu?s+'c':s;let Lc=layers.get(k);if(!Lc){Lc=document.createElement('canvas');Lc.width=Lc.height=s;if(cpu)Lc.getContext('2d',{willReadFrequently:true});layers.set(k,Lc)}return Lc}
function render(c,s,style,T,showText,bare){
 c.fillStyle='#fff';c.fillRect(0,0,s,s);photo(c,s);
 if(bare)return;
 const cpu=!!(c.getContextAttributes&&c.getContextAttributes().willReadFrequently),Ly=layer(s,cpu),lc=Ly.getContext('2d');lc.clearRect(0,0,s,s);
 frame(lc,s,style,T,showText?st.text.trim():'');
 c.save();c.globalAlpha=st.alpha/100;c.drawImage(Ly,0,0);c.restore();
}
/* draw() asks for a redraw on the next animation frame (at most one per frame); paint() redraws now. */
let need=false;
function draw(){need=true}
function paint(){need=false;render(ctx,S,st.style,st.t,st.useText,st.compare)}
function drawThumbs(){qsa('.sty canvas').forEach(cn=>render(cn.getContext('2d'),cn.width,cn.parentNode.dataset.s,.2,false))}

/* UI */
$('styles').innerHTML=STYLES.map(k=>`<button class="sty${SPECIAL.has(k)?' sp':''}" type="button" data-s="${k}" aria-pressed="false"><canvas width="150" height="150"></canvas><span></span></button>`).join('');
function buildChips(){const list=t('texts');$('chips').innerHTML=list.map(()=>'<button class="chip" type="button" dir="auto"></button>').join('');[...$('chips').children].forEach((b,i)=>{b.textContent=list[i];b.dataset.v=list[i]});syncChips()}
function syncChips(){[...$('chips').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.text))}
function syncReset(){$('reset').disabled=Object.keys(DEF).every(k=>Math.abs(st[k]-DEF[k])<1e-6);$('fit').disabled=['zoom','ox','oy'].every(k=>Math.abs(st[k]-DEF[k])<1e-6)}
function setVal(id,v){$(id).value=v;$(id+'V').textContent=v+'%'}
let toastTimer=0;
function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('on'),Math.max(2200,m.length*70))}
function fmt(sec){sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function syncExport(){
 const isVid=st.kind==='video';
 $('gifBtn').disabled=!st.anim||isVid;
 $('vidBtn').disabled=!(st.anim||isVid)||!canRec();
 $('speedRow').hidden=!st.anim;$('trim').hidden=!isVid;
 $('exNote').textContent=isVid?t('nVid'):st.anim?t('nAnim'):t('nPic');
}
function applyLang(l){
 L=T[l]?l:'en';const h=document.documentElement;h.lang={ckb:'ckb',bdn:'kmr-Arab',en:'en',ar:'ar'}[L];h.dir=L==='en'?'ltr':'rtl';$('lang').value=L;
 qsa('[data-i]').forEach(e=>{e.textContent=t(e.dataset.i)});qsa('[data-ia]').forEach(e=>{e.setAttribute('aria-label',t(e.dataset.ia));e.title=t(e.dataset.ia)});
 if(st.media)$('fileLbl').textContent=t('change');
 document.title=t('title');
 qsa('.sty').forEach(b=>{b.querySelector('span').textContent=t('s_'+b.dataset.s)});
 const all=Object.values(T).flatMap(x=>x.texts);if(!st.text||all.includes(st.text))st.text=t('texts')[0];
 $('txt').value=st.text;buildChips();syncExport();$('ovClose').textContent=busy?t('cancel'):t('close');
 fc.clear();draw();drawThumbs();showCount();
}
function setStyle(k){if(!STYLES.includes(k))k='ring';st.style=k;qsa('.sty').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k)));draw();store.set()}
function setAnim(on){st.anim=on;$('anim').checked=on;if(!on)st.t=.2;syncExport();draw();store.set()}

$('lang').addEventListener('change',e=>{applyLang(e.target.value);store.set()});
$('styles').addEventListener('click',e=>{const b=e.target.closest('.sty');if(b){setStyle(b.dataset.s);buzz();commit()}});
$('anim').addEventListener('change',e=>{setAnim(e.target.checked);commit()});
$('enh').addEventListener('change',e=>{st.enhance=e.target.checked;draw();drawThumbs();store.set();commit()});
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;st.text=b.dataset.v;$('txt').value=st.text;if(!st.useText){st.useText=true;$('useText').checked=true;$('txt').disabled=false}syncChips();draw();store.set();commit()});
$('txt').addEventListener('input',e=>{st.text=e.target.value;syncChips();draw();store.set();clearTimeout(commitTimer);commitTimer=setTimeout(commit,700)});
$('useText').addEventListener('change',e=>{st.useText=e.target.checked;$('txt').disabled=!st.useText;draw();store.set();commit()});
['zoom','size','speed','alpha'].forEach(id=>$(id).addEventListener('input',e=>{const v=+e.target.value;st[id]=id==='zoom'?v/100:v;$(id+'V').textContent=v+'%';if(id==='zoom')st.moved=true;draw();syncReset();store.set()}));
['size','alpha'].forEach(id=>$(id).addEventListener('change',drawThumbs));
['zoom','size','alpha'].forEach(id=>$(id).addEventListener('change',()=>commit()));
$('reset').addEventListener('click',()=>{Object.assign(st,DEF);setVal('zoom',100);setVal('size',10);setVal('alpha',100);draw();drawThumbs();syncReset();store.set();commit();toast(t('resetDone'))});
$('crop').addEventListener('click',()=>$('stage').classList.toggle('sq'));
const cmpOn=e=>{e.preventDefault();st.compare=true;draw()},cmpOff=()=>{if(st.compare){st.compare=false;draw()}};
$('cmp').addEventListener('pointerdown',cmpOn);['pointerup','pointerleave','pointercancel'].forEach(ev=>$('cmp').addEventListener(ev,cmpOff));
$('cmp').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')cmpOn(e)});$('cmp').addEventListener('keyup',cmpOff);
/* Tabs (WAI-ARIA tabs pattern): one tab in the Tab order, arrow keys move between tabs (mirrored right to left), Home and End. */
function selectTab(b,focus){qsa('.tab').forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1});qsa('.sec[data-tab]').forEach(x=>x.classList.toggle('on',x.dataset.tab===b.dataset.t));if(focus)b.focus()}
qsa('.tabs')[0].addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)selectTab(b)});
qsa('.tabs')[0].addEventListener('keydown',e=>{const tabs=[...qsa('.tab')],i=tabs.indexOf(document.activeElement);if(i<0)return;
 const rtl=document.dir==='rtl',k=e.key,n=tabs.length;let j;
 if(k==='ArrowRight')j=rtl?i-1:i+1;else if(k==='ArrowLeft')j=rtl?i+1:i-1;else if(k==='Home')j=0;else if(k==='End')j=n-1;else return;
 e.preventDefault();selectTab(tabs[(j+n)%n],true)});

/* media */
let faceMod=null,faceReady=null;
async function centreFace(im){
 const tag=$('busyTag');tag.textContent=t('finding');tag.hidden=false;
 try{
  /* let the new photo appear first: loading and running detection can block the page for a moment */
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,50)));
  const d=await Promise.race([(async()=>{
   faceMod=faceMod||await import('./lib/face-api.esm.js');
   faceReady=faceReady||faceMod.nets.tinyFaceDetector.loadFromUri('lib/model');await faceReady;
   return faceMod.detectSingleFace(im,new faceMod.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.4}));
  })(),new Promise((_,no)=>setTimeout(()=>no(new Error('face timeout')),20000))]);
  if(!d||st.media!==im||st.moved)return;
  const b=d.box,[mw,mh]=dims(),k0=Math.max(S/mw,S/mh);
  const z=Math.min(3,Math.max(1,.36*S/(b.height*1.25*k0)));const k=k0*z,w=mw*k,h=mh*k;
  const fx=(b.x+b.width/2)*k,fy=(b.y+b.height/2)*k;
  let x0=S*.5-fx,y0=S*.46-fy;x0=Math.min(0,Math.max(S-w,x0));y0=Math.min(0,Math.max(S-h,y0));
  st.zoom=z;st.ox=(x0-(S-w)/2)/S;st.oy=(y0-(S-h)/2)/S;setVal('zoom',Math.round(z*100));draw();syncReset();commit();toast(t('face'));
 }catch(e){faceReady=null;if(st.media===im)toast(t(navigator.onLine?'faceErr':'faceOff'))}
 finally{tag.hidden=true}
}
function loaded(kind,name){
 st.kind=kind;st.moved=false;Object.assign(st,{zoom:1,ox:0,oy:0});setVal('zoom',100);
 $('fileLbl').textContent=t('change');$('addPill').hidden=true;
 $('play').hidden=$('mute').hidden=kind!=='video';
 if(kind==='video'){
  const d=isFinite(vid.duration)?vid.duration:MAXVID;st.vStart=0;st.vLen=Math.min(d,15,MAXVID);
  $('vStart').max=Math.max(0,d-1).toFixed(1);$('vStart').value=0;syncTrim();
  $('media').textContent=`${name} · ${fmt(d)}`;
 }else $('media').textContent=name;
 syncExport();syncReset();draw();drawThumbs();
 if(kind==='image')centreFace(st.media);
}
function syncTrim(){
 const d=isFinite(vid.duration)?vid.duration:MAXVID,maxLen=Math.max(1,Math.min(MAXVID,d-st.vStart));
 st.vLen=Math.min(st.vLen,maxLen);$('vLen').max=maxLen.toFixed(1);$('vLen').value=st.vLen;
 $('vStartV').textContent=fmt(st.vStart);$('vLenV').textContent=Math.round(st.vLen)+' s';
}
$('vStart').addEventListener('input',e=>{st.vStart=+e.target.value;syncTrim();vid.currentTime=st.vStart});
$('vLen').addEventListener('input',e=>{st.vLen=+e.target.value;syncTrim()});
/* object URLs: at most one per owner ('media' = current photo or video, 'result' = last export); replacing one revokes the old one */
const urls={};
function setUrl(owner,blob){if(urls[owner])URL.revokeObjectURL(urls[owner]);urls[owner]=blob?URL.createObjectURL(blob):null;return urls[owner]}
function dropUrl(u){if(u)URL.revokeObjectURL(u)}
function releaseVideo(){vid.pause();vid.onloadeddata=vid.onerror=null;vid.removeAttribute('src');vid.load()}
/* import limits (issue #3) */
const MB=1048576,LIM={photoBytes:40*MB,photoPixels:50e6,photoSide:2160,videoBytes:500*MB,videoSeconds:600};
const HEIF=/^(heic|heix|hevc|heim|heis|mif1|msf1)$/;
/* file kind from the MIME type, or from the first bytes when the type is empty or generic (some Android pickers) */
async function sniff(f){
 const type=f.type||'',heic=/hei[cf]/i.test(type)||/\.hei[cf]$/i.test(f.name||'');
 if(/^image\//.test(type))return {kind:'image',heic};
 if(/^video\//.test(type))return {kind:'video',heic:false};
 let b;try{b=new Uint8Array(await f.slice(0,12).arrayBuffer())}catch(e){return {kind:'',heic}}
 const str=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(b[0]===0xFF&&b[1]===0xD8&&b[2]===0xFF||str(1,3)==='PNG'||str(0,4)==='GIF8'||str(0,4)==='RIFF'&&str(8,4)==='WEBP')return {kind:'image',heic:false};
 if(str(4,4)==='ftyp'){const brand=str(8,4);if(HEIF.test(brand)||brand==='avif')return {kind:'image',heic:brand!=='avif'};return {kind:'video',heic:false}}
 if(b[0]===0x1A&&b[1]===0x45&&b[2]===0xDF&&b[3]===0xA3)return {kind:'video',heic:false};
 return {kind:'',heic};
}
async function loadFile(f){
 if(!f)return;
 if(!f.size){toast(t('eType'));return}
 const {kind,heic}=await sniff(f);
 if(kind==='video'){
  if(f.size>LIM.videoBytes){toast(t('eVidBig'));return}
  const u=URL.createObjectURL(f);
  /* read the duration with a separate element first, so a rejected video doesn't replace the current one */
  const ok=await new Promise(r=>{const p=document.createElement('video');p.preload='metadata';p.muted=true;
   const done=v=>{p.onloadedmetadata=p.onerror=null;p.removeAttribute('src');p.load();r(v)};
   p.onloadedmetadata=()=>done(isFinite(p.duration)&&p.duration>LIM.videoSeconds?'long':'ok');p.onerror=()=>done('error');p.src=u});
  if(ok!=='ok'){dropUrl(u);toast(t(ok==='long'?'eVidLong':'eVideo'));return}
  vid.pause();vid.src=u;vid.muted=!actx&&st.muted;
  vid.onloadeddata=()=>{vid.onloadeddata=vid.onerror=null;dropUrl(urls.media);urls.media=u;st.media=vid;loaded('video',f.name);vid.play().then(syncPlay).catch(syncPlay);
   if(isFinite(vid.duration)&&vid.duration>MAXVID+.5)setTimeout(()=>toast(t('vMax')),300)};
  vid.onerror=()=>{vid.onloadeddata=vid.onerror=null;dropUrl(u);toast(t('eVideo'))};
  vid.load();return;
 }
 if(kind!=='image'){toast(t('eType'));return}
 if(f.size>LIM.photoBytes){toast(t('eBig'));return}
 const im=new Image();let u=URL.createObjectURL(f);
 im.onload=()=>{
  const w=im.naturalWidth,h=im.naturalHeight;
  if(w*h>LIM.photoPixels){dropUrl(u);toast(t('eBig'));return}
  /** @type {HTMLImageElement|HTMLCanvasElement} */
  let media=im;
  /* large camera photos are downscaled once, so every redraw stays fast */
  if(Math.max(w,h)>LIM.photoSide){const k=LIM.photoSide/Math.max(w,h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
   const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);media=c;dropUrl(u);u=null}
  if(vid.getAttribute('src'))releaseVideo();dropUrl(urls.media);urls.media=u;st.media=media;loaded('image',f.name)};
 im.onerror=()=>{dropUrl(u);toast(t(heic?'eHeic':'ePhoto'))};
 im.src=u;
}
/* The upload labels act as buttons, so the keyboard can reach them (the file input itself is hidden). */
qsa('label[for=file]').forEach(l=>l.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}}));
$('file').addEventListener('change',e=>{loadFile(e.target.files[0]);e.target.value=''});
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])});
document.addEventListener('paste',e=>{const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it)loadFile(it.getAsFile())});
function syncPlay(){const p=!vid.paused;$('playIco').innerHTML=p?'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>':'<path d="M8 5l11 7-11 7z"/>'}
$('play').addEventListener('click',()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause();setTimeout(syncPlay,50)});
let actx=null,mdest=null,gain=null;
function ensureAudio(){
 if(actx)return true;
 try{const AC=window.AudioContext||window.webkitAudioContext;actx=new AC();const src=actx.createMediaElementSource(vid);mdest=actx.createMediaStreamDestination();gain=actx.createGain();src.connect(mdest);src.connect(gain);gain.connect(actx.destination);vid.muted=false;gain.gain.value=st.muted?0:1;return true}catch(e){actx=null;return false}
}
function syncMute(){$('muteIco').innerHTML=st.muted?'<path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/>':'<path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>'}
$('mute').addEventListener('click',()=>{st.muted=!st.muted;ensureAudio();if(actx){actx.resume();gain.gain.value=st.muted?0:1}else vid.muted=st.muted;syncMute()});

/* drag + pinch */
const stage=$('stage'),pts=new Map();let g0=null;
function gest(){const p=[...pts.values()];const cx=p.reduce((a,b)=>a+b.x,0)/p.length,cy=p.reduce((a,b)=>a+b.y,0)/p.length;const d=p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;return{cx,cy,d,ox:st.ox,oy:st.oy,zoom:st.zoom}}
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.add'))return;stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});g0=gest()});
stage.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=gest(),w=stage.clientWidth;
 st.ox=g0.ox+(g.cx-g0.cx)/w;st.oy=g0.oy+(g.cy-g0.cy)/w;st.moved=true;
 if(g0.d&&g.d){st.zoom=Math.min(3,Math.max(1,g0.zoom*g.d/g0.d));setVal('zoom',Math.round(st.zoom*100))}
 draw();syncReset()});
const up=e=>{pts.delete(e.pointerId);g0=pts.size?gest():null;if(!pts.size)commit()};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
/* Keyboard: arrow keys move the photo (Shift: larger steps), + and − zoom, 0 fits it. Same limits as dragging and the wheel. */
function fit(){st.moved=true;Object.assign(st,{zoom:1,ox:0,oy:0});setVal('zoom',100);draw();syncReset();commit()}
$('fit').addEventListener('click',fit);
stage.addEventListener('keydown',e=>{if(e.target!==stage||e.ctrlKey||e.metaKey||e.altKey)return;
 const step=e.shiftKey?.05:.01,k=e.key;let z=st.zoom;
 if(k==='ArrowLeft')st.ox-=step;else if(k==='ArrowRight')st.ox+=step;else if(k==='ArrowUp')st.oy-=step;else if(k==='ArrowDown')st.oy+=step;
 else if(k==='+'||k==='=')z+=.05;else if(k==='-'||k==='_')z-=.05;else if(k==='0'){e.preventDefault();fit();return}else return;
 e.preventDefault();st.moved=true;st.zoom=Math.min(3,Math.max(1,z));setVal('zoom',Math.round(st.zoom*100));draw();syncReset();clearTimeout(commitTimer);commitTimer=setTimeout(commit,400)});
stage.addEventListener('wheel',e=>{e.preventDefault();st.moved=true;st.zoom=Math.min(3,Math.max(1,st.zoom-Math.sign(e.deltaY)*.08));setVal('zoom',Math.round(st.zoom*100));draw();syncReset();clearTimeout(commitTimer);commitTimer=setTimeout(commit,400)},{passive:false});

/* export */
let result=null,busy=false,cancelRec=null;
/* Result sheet: focus moves in on open, Tab stays inside, focus returns to the button that opened it. */
let opener=null;
function focusables(){return [...$('ov').querySelectorAll('button,a[href],video[controls]')].filter(e=>!e.disabled&&e.offsetParent!==null)}
function hideSheet(){$('ov').classList.remove('on');$('ov').removeAttribute('aria-busy');const o=opener;opener=null;if(o&&o.isConnected)o.focus()}
function barDone(){$('bar').hidden=true;$('ov').removeAttribute('aria-busy')}
function prog(f){const v=Math.round(Math.min(1,Math.max(0,f))*100);$('barI').style.width=v+'%';$('bar').setAttribute('aria-valuenow',v)}
$('ov').addEventListener('keydown',e=>{if(e.key!=='Tab')return;const f=focusables();if(!f.length)return;const a=f[0],z=f[f.length-1];
 if(e.shiftKey&&(document.activeElement===a||!$('ov').contains(document.activeElement))){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
function openSheet(title){if(!$('ov').classList.contains('on'))opener=document.activeElement;$('ovT').textContent=title;$('ov').classList.add('on');$('ov').setAttribute('aria-busy','true');$('ovSave').disabled=true;$('ovMsg').textContent='';$('bar').hidden=false;$('ovImg').hidden=false;$('ovImg').removeAttribute('src');$('ovVid').hidden=true;$('next').hidden=true;$('ovClose').textContent=busy?t('cancel'):t('close');prog(0);$('ovClose').focus()}
function ready(blob,name,kind){
 result={blob,name,kind};const u=setUrl('result',blob);barDone();$('ovSave').disabled=false;$('ovClose').textContent=t('close');
 if(kind==='video'){$('ovVid').src=u;$('ovVid').hidden=false;$('ovImg').hidden=true}else $('ovImg').src=u;
 $('ovMsg').textContent=kind==='gif'?t('rGif'):kind==='video'?t('rVid'):kind==='story'?t('rStory'):t('rPic');$('ovImg').classList.toggle('tall',kind==='story');
 $('next').hidden=false;$('next').querySelector('strong').hidden=kind!=='png';$('ovSave').focus();
}
function closeSheet(){if(cancelRec){cancelRec();return}if(!$('ov').classList.contains('on'))return;hideSheet();const v=$('ovVid');v.pause();v.removeAttribute('src');v.load();$('ovImg').removeAttribute('src');result=null;setUrl('result',null)}
$('ovClose').addEventListener('click',closeSheet);
$('ov').addEventListener('click',e=>{if(e.target===$('ov')&&!busy)closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)closeSheet()});
$('ovSave').addEventListener('click',async()=>{
 if(!result)return;const {blob,name}=result;
 try{
  {const file=new File([blob],name,{type:blob.type});
   if(navigator.canShare&&matchMedia('(pointer:coarse)').matches&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});
   else{const a=document.createElement('a');a.href=urls.result;a.download=name;document.body.appendChild(a);a.click();a.remove()}}
  buzz();toast(t('saved'));track('save-'+name.split('.').pop());
 }catch(e){if(e&&e.name!=='AbortError')$('ovMsg').textContent=t('eSave')}
});
$('challenge').addEventListener('click',async()=>{
 const url=/github\.io$/.test(location.hostname)?location.origin+location.pathname:SITE,text=t('share');
 try{if(navigator.share){await navigator.share({title:t('title'),text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+' '+url);toast(t('copied'))}catch(e){location.href='https://wa.me/?text='+encodeURIComponent(text+' '+url)}
});
$('pngBtn').addEventListener('click',()=>{openSheet(t('picture'));paint();cv.toBlob(b=>ready(b,'kurdistan-profile.png','png'),'image/png')});


/* undo */
const hist=[],fut=[];let lastSnap='',commitTimer=0;
function snap(){return JSON.stringify({style:st.style,size:st.size,alpha:st.alpha,zoom:st.zoom,ox:st.ox,oy:st.oy,text:st.text,useText:st.useText,anim:st.anim,enhance:st.enhance})}
function commit(){const x=snap();if(x===lastSnap)return;hist.push(lastSnap);if(hist.length>60)hist.shift();fut.length=0;lastSnap=x;syncHist()}
function syncHist(){$('undo').disabled=!hist.length;$('redo').disabled=!fut.length}
function syncAll(){setVal('zoom',Math.round(st.zoom*100));setVal('size',st.size);setVal('alpha',st.alpha);$('txt').value=st.text;$('useText').checked=st.useText;$('txt').disabled=!st.useText;$('enh').checked=st.enhance;syncChips();setStyle(st.style);setAnim(st.anim);syncReset();drawThumbs()}
function undo(){if(!hist.length)return;fut.push(lastSnap);Object.assign(st,JSON.parse(hist.pop()));lastSnap=snap();syncAll();syncHist();toast(t('undone'));buzz()}
function redo(){if(!fut.length)return;hist.push(lastSnap);Object.assign(st,JSON.parse(fut.pop()));lastSnap=snap();syncAll();syncHist();toast(t('redone'));buzz()}
$('undo').addEventListener('click',undo);$('redo').addEventListener('click',redo);
/* Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl+Y redo. Not while typing in the text box, which has its own undo. */
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||document.activeElement===$('txt'))return;const k=e.key.toLowerCase();
 if(k==='z'&&!e.shiftKey){e.preventDefault();undo()}else if((k==='z'&&e.shiftKey)||(k==='y'&&!e.metaKey)){e.preventDefault();redo()}});
function buzz(){try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}

/* story */
function wrap(c,text,maxW){const words=text.split(' '),lines=[];let cur='';for(const w of words){const n=cur?cur+' '+w:w;if(c.measureText(n).width>maxW&&cur){lines.push(cur);cur=w}else cur=n}if(cur)lines.push(cur);return lines}
function renderStory(){
 const W=1080,H=1920,o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');
 stripes(c,0,0,W,H);
 const cy=H/2,r=450;
 c.fillStyle=C.gold;for(let i=0;i<21;i++){const a=i*TAU/21-Math.PI/2,hw=Math.PI/21*.5;c.beginPath();c.moveTo(W/2+(r+10)*Math.cos(a-hw),cy+(r+10)*Math.sin(a-hw));c.lineTo(W/2+(r+170)*Math.cos(a),cy+(r+170)*Math.sin(a));c.lineTo(W/2+(r+10)*Math.cos(a+hw),cy+(r+10)*Math.sin(a+hw));c.fill()}
 const p=document.createElement('canvas');p.width=p.height=900;render(p.getContext('2d'),900,st.style,st.t,st.useText);
 c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=40;c.shadowOffsetY=12;c.beginPath();c.arc(W/2,cy,r+14,0,TAU);c.fillStyle='#fff';c.fill();c.restore();
 c.save();c.beginPath();c.arc(W/2,cy,r,0,TAU);c.clip();c.drawImage(p,W/2-r,cy-r,2*r,2*r);c.restore();
 const rtl=L!=='en';c.direction=rtl?'rtl':'ltr';c.textAlign='center';c.textBaseline='middle';
 c.font=font(78);let lines=wrap(c,t('storyTitle'),920);if(lines.length>1)lines=wrap(c,t('storyTitle'),Math.min(920,c.measureText(t('storyTitle')).width/lines.length*1.12));lines=lines.slice(0,3);c.fillStyle='#fff';c.shadowColor='rgba(0,0,0,.25)';c.shadowBlur=12;
 lines.forEach((ln,i)=>c.fillText(ln,W/2,250-(lines.length-1)*48+i*96));c.shadowBlur=0;
 c.font=font(56);c.fillText(t('storyCta'),W/2,1560);
 const url=SITE.replace('https://','').replace(/\/$/,'');c.font=font(44);const uw=c.measureText(url).width+70;
 c.fillStyle=C.gold;c.beginPath();c.roundRect?c.roundRect(W/2-uw/2,1625,uw,96,48):c.rect(W/2-uw/2,1625,uw,96);c.fill();
 c.direction='ltr';c.fillStyle='#111412';c.fillText(url,W/2,1675);
 c.fillStyle='#fff';c.font=font(40,500);c.fillText('#KurdistanFlag',W/2,1790);
 return o;
}
$('storyBtn').addEventListener('click',()=>{openSheet(t('story'));const o=renderStory();o.toBlob(b=>{ready(b,'kurdistan-story.png','story')},'image/png')});

/* GIF: frames are rendered here one at a time and encoded in a worker (gif-worker.js), with at most
   two frames in flight; browsers without module workers encode here, still one frame at a time. */
const moduleWorkers=(()=>{let ok=false;try{new Worker('data:text/javascript,',/** @type {WorkerOptions} */({get type(){ok=true;return 'module'}})).terminate()}catch(e){}return ok})();
async function gifEncoder(sample,delay){
 if(!moduleWorkers){
  const {GIFEncoder,quantize,applyPalette}=await import('./gifenc.esm.js');
  const palette=quantize(sample,256),enc=GIFEncoder();
  return {async add(d,w,h){enc.writeFrame(applyPalette(d,palette),w,h,{palette,delay,repeat:0});await new Promise(r=>setTimeout(r))},
   async finish(){enc.finish();return enc.bytes()},stop(){}};
 }
 const w=new Worker('gif-worker.js',{type:'module'});let inflight=0,next=null,done=null;
 const failure=new Promise((_,no)=>{const fail=/** @param {Event} e */e=>{if(e.preventDefault)e.preventDefault();no(new Error('GIF worker failed'))};w.onerror=fail;w.onmessageerror=fail});failure.catch(()=>{});
 const race=p=>Promise.race([p,failure]);
 w.onmessage=({data:m})=>{if(m.type==='frame'){inflight--;if(next){const r=next;next=null;r()}}else if(m.type==='done'&&done)done(m.bytes)};
 w.postMessage({type:'start',sample,delay},[sample.buffer]);
 return {async add(d,width,height){while(inflight>=2)await race(new Promise(r=>{next=r}));inflight++;w.postMessage({type:'frame',data:d,width,height},[d.buffer]);await new Promise(r=>setTimeout(r))},
  finish(){const p=new Promise(r=>{done=r});w.postMessage({type:'finish'});return race(p).finally(()=>w.terminate())},
  stop(){w.terminate()}};
}
$('gifBtn').addEventListener('click',async()=>{
 if(busy)return;busy=true;openSheet('GIF');
 let cancelled=false,enc=null;
 const end=()=>{busy=false;cancelRec=null;if(enc)enc.stop()};
 cancelRec=()=>{cancelled=true;end();hideSheet()};
 try{
  const N=30,s=480,o=document.createElement('canvas');o.width=o.height=s;const oc=o.getContext('2d',{willReadFrequently:true});
  const grab=i=>{render(oc,s,st.style,i/N,st.useText);return oc.getImageData(0,0,s,s).data};
  /* palette from three frames spread over the loop */
  const tick=()=>new Promise(r=>setTimeout(r)),f=[];for(const i of [0,10,20]){f.push(new Uint32Array(grab(i).buffer));await tick()}
  const mix=new Uint8ClampedArray(s*s*4),m32=new Uint32Array(mix.buffer);for(let j=0;j<s*s;j++)m32[j]=f[j%3][j];
  enc=await gifEncoder(mix,Math.round(PERIOD*1000/N/(st.speed/100)));
  for(let i=0;i<N;i++){if(cancelled)return;await enc.add(grab(i),s,s);prog((i+1)/N)}
  if(cancelled)return;const bytes=await enc.finish();if(cancelled)return;
  end();ready(new Blob([bytes],{type:'image/gif'}),'kurdistan-profile.gif','gif');
 }catch(e){if(cancelled)return;end();barDone();$('ovMsg').textContent=t('eGif');$('ovClose').textContent=t('close')}
});
function recType(){if(!window.MediaRecorder)return '';for(const x of ['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm'])if(MediaRecorder.isTypeSupported(x))return x;return ''}
/* what was actually recorded: the container from the file's first bytes, and whether it is H.264 in MP4,
   the one combination iPhone and Instagram reliably play (issue #6) */
async function inspectVideo(blob){
 const b=new Uint8Array(await blob.slice(0,65536).arrayBuffer()),txt=String.fromCharCode(...b.subarray(0,Math.min(b.length,65536)));
 if(txt.slice(4,8)==='ftyp')return {ext:'mp4',mime:'video/mp4',compat:txt.includes('avc1')};
 if(b[0]===0x1A&&b[1]===0x45&&b[2]===0xDF&&b[3]===0xA3)return {ext:'webm',mime:'video/webm',compat:false};
 return {ext:'webm',mime:blob.type||'video/webm',compat:false};
}
function canRec(){return !!(cv.captureStream&&recType())}
$('vidBtn').addEventListener('click',async()=>{
 if(busy)return;const type=recType(),isVid=st.kind==='video';
 const stream=cv.captureStream(30);
 if(isVid&&ensureAudio()){await actx.resume().catch(()=>{});mdest.stream.getAudioTracks().forEach(x=>stream.addTrack(x))}
 const endStream=()=>stream.getTracks().forEach(x=>{stream.removeTrack(x);if(x.kind==='video')x.stop()});
 let rec;try{rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8e6})}catch(e){endStream();openSheet(t('video'));barDone();$('ovMsg').textContent=t('eRec');return}
 busy=true;openSheet(t('video'));$('ovMsg').textContent=(isVid?t('recClip'):t('recording'))+(/mp4/.test(type)?'':' '+t('wCompat'));
 const parts=[];let stopped=false,cancelled=false,failed=false;rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 const dur=isVid?st.vLen:Math.min(8,2*PERIOD/(st.speed/100)),end=st.vStart+dur;
 const stop=()=>{if(stopped)return;stopped=true;rec.stop();if(isVid){vid.play().catch(()=>{});syncPlay()}};
 cancelRec=()=>{cancelled=true;stop()};
 rec.onerror=()=>{failed=true;stop()};
 const begin=()=>{try{rec.start(250);return true}catch(e){stopped=true;endStream();busy=false;cancelRec=null;barDone();$('ovMsg').textContent=t('eRecFail');$('ovClose').textContent=t('close');return false}};
 rec.onstop=async()=>{endStream();busy=false;cancelRec=null;if(cancelled){hideSheet();return}
  const blob=new Blob(parts,{type:type.split(';')[0]});
  if(failed||!blob.size){barDone();$('ovMsg').textContent=t('eRecFail');$('ovClose').textContent=t('close');return}
  const v=await inspectVideo(blob);ready(new Blob(parts,{type:v.mime}),'kurdistan-'+(isVid?'video':'profile')+'.'+v.ext,'video');
  if(!v.compat)$('ovMsg').textContent=t('rVid')+' '+t('wCompat')};
 if(isVid){vid.pause();vid.currentTime=st.vStart;await /** @type {Promise<void>} */(new Promise(r=>{vid.onseeked=()=>{vid.onseeked=null;r()};setTimeout(r,800)}));vid.onended=stop;if(!begin())return;await vid.play().catch(()=>{});syncPlay()}
 else{st.t=0;if(!begin())return}
 const t0=performance.now();
 const tick=()=>{if(stopped)return;const p=isVid?(vid.currentTime-st.vStart)/dur:(performance.now()-t0)/1000/dur;prog(p);if(p>=1||(isVid&&vid.currentTime>=end-.03))stop();else requestAnimationFrame(tick)};requestAnimationFrame(tick);
});

let last=performance.now();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;let dirty=false;
 if(st.anim&&(!reduce||busy)){st.t=(st.t+dt/PERIOD*st.speed/100)%1;dirty=true}
 if(st.kind==='video'){
  if(!busy&&!vid.paused&&(vid.currentTime>=st.vStart+st.vLen||vid.currentTime<st.vStart-.2||vid.ended)){vid.currentTime=st.vStart;if(vid.paused)vid.play().catch(()=>{})}
  if(!vid.paused)dirty=true;
 }
 if(dirty||need)paint();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
vid.addEventListener('ended',()=>{if(!busy){vid.currentTime=st.vStart;vid.play().catch(()=>{})}});

/* app install, analytics, counter */
let deferred=null;
/* install: the browser's own prompt where it exists; on iPhone and iPad a short guide (issue #10) */
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const helpSeen=()=>{try{return localStorage.getItem('kf-install-help')==='1'}catch(e){return false}};
if(ios&&!installed()&&!helpSeen())$('install').hidden=false;
$('iosApp').hidden=!/Instagram|FBAN|FBAV/.test(navigator.userAgent);
$('iosHelp').addEventListener('close',()=>{try{localStorage.setItem('kf-install-help','1')}catch(e){}$('install').hidden=true});
$('privBtn').addEventListener('click',()=>$('privHelp').showModal());
addEventListener('appinstalled',()=>{$('install').hidden=true;deferred=null});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!installed())$('install').hidden=false});
$('install').addEventListener('click',async()=>{if(!deferred){if(ios)$('iosHelp').showModal();return}deferred.prompt();await deferred.userChoice.catch(()=>null);deferred=null;$('install').hidden=true});
const hosted=/github\.io$/.test(location.hostname);
/* installed app: fetch the face files in the background once, so face centring also works offline (issue #9) */
if(hosted&&navigator.onLine&&matchMedia('(display-mode: standalone)').matches)
 (window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>['lib/face-api.esm.js','lib/model/tiny_face_detector_model-weights_manifest.json','lib/model/tiny_face_detector_model.bin'].forEach(u=>fetch(u).catch(()=>{})));
/* service worker; a new version waits until the user chooses Reload (issue #8) */
if(hosted&&'serviceWorker' in navigator){
 let reloading=false;
 const offer=w=>{if(!w||!navigator.serviceWorker.controller)return;$('upd').hidden=false;$('updBtn').onclick=()=>{reloading=true;$('upd').hidden=true;w.postMessage('SKIP_WAITING')}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading)location.reload()});
 navigator.serviceWorker.register('sw.js').then(reg=>{
  if(reg.waiting)offer(reg.waiting);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')offer(w)})});
  setInterval(()=>reg.update().catch(()=>{}),36e5);
 }).catch(()=>{});
}
const GC='kurdsflag';
if(hosted){const sc=document.createElement('script');sc.async=true;sc.src='https://gc.zgo.at/count.js';sc.dataset.goatcounter=`https://${GC}.goatcounter.com/count`;document.head.appendChild(sc)}
/* analytics (PRIVACY.md): GoatCounter page views, plus one event per saved file for the public counter; nothing else */
function track(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}
let countN=0;
function showCount(){$('count').textContent=countN>=25?t('count').replace('{n}',countN.toLocaleString(L==='en'?'en':'ar-IQ')):''}
if(hosted)Promise.all(['save-png','save-gif','save-mp4','save-webm'].map(p=>fetch(`https://${GC}.goatcounter.com/counter/${p}.json`).then(r=>r.ok?r.json():{count:'0'}).then(j=>parseInt(String(j.count).replace(/\D/g,''))||0).catch(()=>0))).then(a=>{countN=a.reduce((x,y)=>x+y,0);showCount()});

/* boot */
$('useText').checked=st.useText;$('txt').disabled=!st.useText;
setVal('size',st.size);setVal('alpha',st.alpha);setVal('speed',st.speed);
$('enh').checked=st.enhance;$('enhRow').hidden=!FILTER;syncMute();setStyle(st.style);setAnim(!!st.anim);syncReset();
applyLang(detectLang());lastSnap=snap();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fc.clear();draw();drawThumbs()});
/* A font that loads later (Vazirmatn on a language switch) replaces text drawn with a fallback font. */
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{fc.clear();strips.clear();arcs.clear();draw();drawThumbs()});
}
