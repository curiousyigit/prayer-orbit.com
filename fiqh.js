/* What each school says about the time of each prayer, shown by the (i) button on the details card.
   Summarised from what the schools' texts commonly state; for a personal ruling the user is told to ask a scholar.

   For every prayer and school:  s = when it starts   e = when it ends   b = the preferred way / time in that school
   Every text is { ar, en }. Optional `extra` per prayer: a short note under the list.

   Technical terms (shown in both languages, so kept as in the books):
     zawal = the sun passes its zenith             isfar = the sky brightening before sunrise
     isfirar = the sun turning yellow              shafaq = the twilight glow after sunset (white or red)
     mithl = a shadow equal to the object          mithlayn = twice the object (both without the noon shadow) */
(() => {
const t = (ar, en) => ({ ar, en });

const DAWN   = t('طلوع الفجر الصادق: البياض المعترض في الأفق', 'True dawn (al-fajr al-sadiq): the white light spreading along the horizon');
const ZAWAL  = t('الزوال: ميل الشمس عن وسط السماء', 'Zawal: the sun passes its zenith');
const SUNSET = t('غروب الشمس: غياب القرص كاملًا', 'Sunset: the sun\u2019s disc has fully disappeared');
const SUNRISE = t('طلوع الشمس', 'Sunrise');
const EARLY  = t('أول الوقت', 'At the very start of the time');
const MITHL1 = t('إذا صار ظل كل شيء مثله سوى فيء الزوال', 'When the shadow equals the object, not counting the noon shadow');
const RED    = t('مغيب الشفق الأحمر', 'When the red twilight has gone');
const WHITE_OR_RED = t('مغيب الشفق: الأبيض عند أبي حنيفة، والأحمر عند الصاحبين', 'When the twilight has gone: the white glow (Abu Hanifa) or the red glow (his two companions)');
const DAWN_END = t('طلوع الفجر الصادق', 'True dawn');

self.FIQH = {
  fajr: {
    schools: {
      hanafi:  { s:DAWN, e:SUNRISE,
        b:t('الإسفار: إذا أضاء الأفق، مع الفراغ منها قبل طلوع الشمس', 'Isfar: pray once the sky has brightened, finishing before sunrise') },
      shafii:  { s:DAWN, e:t('طلوع الشمس، ووقت الاختيار إلى الإسفار', 'Sunrise; the time of choice lasts until isfar'),
        b:t('التغليس: في أول الوقت', 'Taghlis: pray at the very start of the time') },
      maliki:  { s:DAWN, e:t('طلوع الشمس، ووقت الاختيار إلى الإسفار، وما بعده للضرورة', 'Sunrise; the time of choice lasts until isfar, after it only by necessity (darura)'),
        b:t('التغليس: في أول الوقت', 'Taghlis: pray at the very start of the time') },
      hanbali: { s:DAWN, e:SUNRISE,
        b:t('التغليس: في أول الوقت', 'Taghlis: pray at the very start of the time') },
      jafari:  { s:DAWN, e:SUNRISE, b:EARLY },
    },
  },

  dhuhr: {
    schools: {
      hanafi:  { s:ZAWAL,
        e:t('إذا صار ظل كل شيء مثليه سوى فيء الزوال (قول أبي حنيفة وعليه المتون)، وعند الصاحبين: مثله',
            'When the shadow is twice the object, not counting the noon shadow (Abu Hanifa, the standard texts); his two companions: once'),
        b:t('التعجيل في الشتاء، والإبراد في شدة الحر صيفًا', 'Early in winter; in the heat of summer a little later, once it cools (ibrad)') },
      shafii:  { s:ZAWAL, e:MITHL1,
        b:t('التعجيل، ويُسنّ الإبراد في شدة الحر لمن يقصد جماعة من بعد', 'Early; ibrad only in great heat, for those walking to a distant congregation') },
      maliki:  { s:ZAWAL, e:MITHL1,
        b:t('التعجيل في الشتاء، وتأخيرها قليلًا في شدة الحر', 'Early in winter; a little later in great heat') },
      hanbali: { s:ZAWAL, e:MITHL1,
        b:t('التعجيل، والإبراد في شدة الحر', 'Early; ibrad in great heat') },
      jafari:  { s:ZAWAL,
        e:t('تختص الظهر بأول أربع ركعات بعد الزوال، ثم تشترك مع العصر إلى ما قبل الغروب بمقدار أربع ركعات',
            'Dhuhr alone for the first four rak‘ahs after zawal; then shared with Asr until four rak‘ahs before sunset'),
        b:t('المبادرة بها بعد الزوال', 'Soon after zawal') },
    },
    extra: {
      title:t('صلاة الجمعة', 'Jumu‘ah'),
      text:t('وقتها وقت الظهر. تصح عند الحنفية والشافعية والمالكية والجعفرية بعد الزوال، وأجاز الحنابلة أداءها قبله (من وقت صلاة العيد). ويعرض التطبيق وقتها من الزوال، وهو قول الجمهور.',
             'Its time is the Dhuhr time. Hanafi, Shafi‘i, Maliki and Ja‘fari: after zawal. The Hanbalis also accept it earlier in the day (from the time of the Eid prayer). The app shows it from zawal, the position of the majority.'),
    },
  },

  asr: {
    schools: {
      hanafi:  { s:t('إذا صار ظل كل شيء مثليه سوى فيء الزوال (قول أبي حنيفة)، وعند الصاحبين: مثله، وبه يعمل كثيرون كما في تركيا',
                     'The shadow is twice the object, not counting the noon shadow (Abu Hanifa); his two companions: once, which many follow, e.g. in Turkey'),
        e:t('غروب الشمس، ويُكره تحريمًا التأخير إلى اصفرار الشمس إلا لمن لم يصلِّ عصر يومه', 'Sunset; delaying until the sun turns yellow (isfirar) is makruh tahrimi, except for that day\u2019s Asr if not yet prayed'),
        b:t('تأخيرها ما لم تتغير الشمس', 'A little later, as long as the sun has not turned yellow') },
      shafii:  { s:MITHL1,
        e:t('غروب الشمس. ووقت الاختيار إلى أن يصير الظل مثليه، ثم وقت جواز، ويُكره بعد الاصفرار', 'Sunset. The time of choice lasts until the shadow is twice the object, then it is permissible, and makruh once the sun turns yellow'),
        b:t('التعجيل في أول الوقت', 'Early, at the start of the time') },
      maliki:  { s:MITHL1,
        e:t('غروب الشمس. ووقت الاختيار إلى اصفرار الشمس، ثم وقت ضرورة', 'Sunset. The time of choice lasts until the sun turns yellow; after that only by necessity'),
        b:t('التعجيل بعد دخول الوقت', 'Early, soon after the time enters') },
      hanbali: { s:MITHL1,
        e:t('غروب الشمس. ووقت الاختيار إلى اصفرار الشمس، وما بعده وقت ضرورة', 'Sunset. The time of choice lasts until the sun turns yellow; after that only by necessity'),
        b:t('التعجيل في أول الوقت', 'Early, at the start of the time') },
      jafari:  { s:t('تصح بعد الظهر مباشرة بمقدار أربع ركعات، فهي مشتركة معها إلى الغروب', 'Valid right after Dhuhr, once its four rak‘ahs can be prayed; shared with Dhuhr until sunset'),
        e:t('الغروب: أي ذهاب الحمرة المشرقية، وهو دخول وقت المغرب', 'Sunset, meaning the eastern redness has gone, which is when Maghrib begins'),
        b:t('في أول وقتها، ويجوز الجمع بينها وبين الظهر', 'Early; praying it right after Dhuhr is valid and common') },
    },
  },

  maghrib: {
    schools: {
      hanafi:  { s:SUNSET, e:WHITE_OR_RED,
        b:t('التعجيل، ويُكره تأخيرها بلا عذر إلى اشتباك النجوم', 'Hasten; delaying it without excuse until the stars crowd the sky is makruh') },
      shafii:  { s:SUNSET,
        e:t('على المعتمد: بقدر الأذان والطهارة وستر العورة والإقامة وخمس ركعات. وفي القديم، واختاره النووي: إلى مغيب الشفق الأحمر',
            'Relied-upon view: only as long as adhan, purification, covering and iqama plus five rak‘ahs take. Older view, preferred by al-Nawawi: until the red twilight has gone'),
        b:t('المبادرة بها عند الغروب وعدم تأخيرها', 'Pray right at sunset; do not delay it') },
      maliki:  { s:SUNSET,
        e:t('وقت الاختيار مقدّر بفعلها بشروطها، ثم تبقى للضرورة', 'The time of choice is only as long as it takes to pray it with its conditions; after that only by necessity'),
        b:t('المبادرة بها عند الغروب وعدم تأخيرها', 'Pray right at sunset; do not delay it') },
      hanbali: { s:SUNSET, e:RED,
        b:t('المبادرة بها عند الغروب', 'Pray right at sunset') },
      jafari:  { s:t('ذهاب الحمرة المشرقية بعد الغروب (احتياطًا)', 'When the eastern redness has gone, some minutes after sunset (as a precaution)'),
        e:t('منتصف الليل مشتركةً مع العشاء، وتختص المغرب بأول ثلاث ركعات', 'Midnight, shared with Isha; Maghrib alone for its first three rak‘ahs'),
        b:EARLY },
    },
  },

  isha: {
    schools: {
      hanafi:  { s:WHITE_OR_RED, e:t('طلوع الفجر الصادق، ويُكره تأخيرها بعد نصف الليل', 'True dawn; delaying it beyond midnight is makruh'),
        b:t('تأخيرها إلى ثلث الليل إن لم يشق على الناس', 'Delay it to the first third of the night, if it is not hard on the people') },
      shafii:  { s:RED,
        e:t('طلوع الفجر الصادق. ووقت الاختيار إلى ثلث الليل (المعتمد)، وفي قول: إلى نصفه', 'True dawn. The time of choice lasts until a third of the night (relied upon); by another view, half'),
        b:t('التعجيل في أول الوقت على الأصح', 'Early, according to the more correct view') },
      maliki:  { s:RED,
        e:t('وقت الاختيار إلى ثلث الليل، ثم وقت ضرورة إلى طلوع الفجر', 'The time of choice lasts until a third of the night; then only by necessity until true dawn'),
        b:t('تأخيرها قليلًا بعد غياب الشفق ما لم يجاوز الثلث', 'A little after the twilight has gone, within the first third') },
      hanbali: { s:RED,
        e:t('وقت الاختيار إلى منتصف الليل (وفي رواية: ثلثه)، ثم وقت ضرورة إلى الفجر', 'The time of choice lasts until midnight (one narration: a third); then only by necessity until true dawn'),
        b:t('تأخيرها إلى ثلث الليل أو نصفه ما لم يشق', 'Delay it up to a third or half of the night, if it is not hard on the people') },
      jafari:  { s:t('بعد المغرب مباشرة بمقدار ثلاث ركعات (وقت مشترك)', 'Right after Maghrib\u2019s three rak‘ahs (a shared time)'),
        e:t('منتصف الليل: نصف ما بين الغروب والفجر، وبعده إلى الفجر لمن له عذر', 'Midnight, halfway between sunset and true dawn; after it, until dawn, only with a valid excuse'),
        b:t('بعد ذهاب الشفق المغربي وهو ما يعرضه التطبيق، ويجوز قبله بعد المغرب', 'From when the western twilight has gone, the time the app shows; praying it right after Maghrib is also valid') },
    },
    extra: {
      title:t('منتصف الليل وثلثه', 'Midnight and a third of the night'),
      text:t('الحنفية والمالكية والشافعية (على ظاهر المذهب) والجعفرية يحسبون الليل من الغروب إلى طلوع الفجر الصادق. وفي كتب الحنابلة (كشاف القناع، وهو اختيار ابن تيمية) يُحسب نصفه إلى طلوع الشمس، بينما يرى ابن عثيمين واللجنة الدائمة أنه إلى الفجر. ويتبع التطبيق نص كل مذهب، ويحسب «عام» من الغروب إلى الشروق.',
             'Hanafi, Maliki, Shafi‘i (the apparent position) and Ja‘fari measure the night from sunset to true dawn. The Hanbali texts (Kashshaf al-Qina‘, also Ibn Taymiyya) halve it to sunrise, while Ibn Uthaymeen and the Permanent Committee measure to true dawn. The app follows each school\u2019s text; \u201cGeneral\u201d uses sunset to sunrise.'),
    },
  },
};
})();
