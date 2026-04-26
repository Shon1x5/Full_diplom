// src/nlp/aspectAnalyzer.ts
// Аспектный анализ: определяем, о каком аспекте говорит отзыв,
// и берём тональность этого предложения как тональность аспекта.

export type Aspect = 'price' | 'delivery' | 'quality' | 'packaging' | 'service';

export interface AspectSentiment {
  aspect: Aspect;
  label: 'positive' | 'negative' | 'neutral';
  label_ru: string;
  mentions: number;
}

export interface AspectAnalysisResult {
  aspects: AspectSentiment[];
  hasAspects: boolean;
}

// ─── Ключевые слова по аспектам ───────────────────────────────────────────────
const ASPECT_KEYWORDS: Record<Aspect, string[]> = {
  price: [
    'цена', 'стоимость', 'дорого', 'дёшево', 'дешево', 'дорогой', 'дешёвый',
    'дешевый', 'цены', 'переплата', 'скидка', 'деньги', 'дороговато', 'дешевле',
    'ценник', 'бюджет', 'переплатил', 'бесплатно', 'экономия', 'стоит',
    'ценовой', 'доступно', 'недорого', 'недорогой', 'стоимости',
  ],
  delivery: [
    'доставка', 'доставили', 'курьер', 'привезли', 'привёз', 'привез',
    'доставить', 'приехало', 'везли', 'везло', 'сроки', 'опоздала', 'задержка',
    'быстрая доставка', 'долгая доставка', 'транспорт', 'посылка', 'пришло',
    'получил', 'пришла', 'ждал', 'ждать', 'отправка', 'трек',
  ],
  quality: [
    'качество', 'качественный', 'брак', 'сломался', 'сломалась', 'дефект',
    'надёжность', 'надежность', 'прочный', 'хрупкий', 'материал', 'работает',
    'функционал', 'не работает', 'сломалось', 'перестал', 'износ', 'прочность',
    'долговечный', 'хрупкость', 'ломается', 'рассыпается', 'треснул',
  ],
  packaging: [
    'упаковка', 'упаковали', 'коробка', 'упаковку', 'упакован', 'пакет',
    'запакован', 'обёртка', 'обертка', 'коробке', 'мятая', 'помятая',
    'защита', 'целая', 'целый', 'повреждена', 'повреждён', 'вскрыта',
  ],
  service: [
    'сервис', 'поддержка', 'продавец', 'менеджер', 'ответил', 'ответили',
    'помогли', 'обслуживание', 'возврат', 'обмен', 'гарантия', 'претензия',
    'жалоба', 'магазин', 'общение', 'вежливый', 'грубый', 'консультант',
  ],
};

const ASPECT_LABELS_RU: Record<Aspect, string> = {
  price:    'Цена',
  delivery: 'Доставка',
  quality:  'Качество',
  packaging:'Упаковка',
  service:  'Сервис',
};

// ─── Аналитик ─────────────────────────────────────────────────────────────────

/**
 * Определяет тональность конкретного предложения по ключевым словам
 * (упрощённый вариант — без полного NLP).
 */
function sentimentOfSentence(sentence: string): 'positive' | 'negative' | 'neutral' {
  const lower = sentence.toLowerCase();

  const POSITIVE_WORDS = [
    'отлично', 'хорошо', 'прекрасно', 'супер', 'быстро', 'доволен', 'рекомендую',
    'отличн', 'хорош', 'превосходн', 'замечательн', 'великолепн', 'классн',
    'нравится', 'понравилось', 'доволен', 'довольн', 'порадовал', 'качественн',
    'надёжн', 'надежн', 'вовремя', 'оперативно', 'аккуратн', 'целая', 'целый',
  ];
  const NEGATIVE_WORDS = [
    'плохо', 'ужасно', 'брак', 'сломан', 'дефект', 'долго', 'разочарован',
    'жалею', 'не рекомендую', 'плох', 'ужасн', 'отвратительн', 'разочарован',
    'задержк', 'опоздал', 'мятая', 'помятая', 'повреждён', 'повреждена',
    'не работает', 'не пришл', 'не доставил', 'дорог', 'переплат',
  ];

  let pos = 0, neg = 0;
  for (const w of POSITIVE_WORDS) if (lower.includes(w)) pos++;
  for (const w of NEGATIVE_WORDS) if (lower.includes(w)) neg++;

  if (pos > neg)  return 'positive';
  if (neg > pos)  return 'negative';
  return 'neutral';
}

/**
 * Анализирует тональность по аспектам для массива отзывов.
 * Каждый отзыв разбивается на предложения, находим аспект и тональность.
 */
export function analyzeAspects(
  reviews: Array<{ text: string; sentiment_label: string }>
): AspectAnalysisResult {
  const counts: Record<Aspect, { positive: number; negative: number; neutral: number }> = {
    price:    { positive: 0, negative: 0, neutral: 0 },
    delivery: { positive: 0, negative: 0, neutral: 0 },
    quality:  { positive: 0, negative: 0, neutral: 0 },
    packaging:{ positive: 0, negative: 0, neutral: 0 },
    service:  { positive: 0, negative: 0, neutral: 0 },
  };

  for (const review of reviews) {
    if (!review.text) continue;
    const lower = review.text.toLowerCase();

    // Разбиваем на предложения
    const sentences = review.text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 5);

    for (const sentence of sentences) {
      const sl = sentence.toLowerCase();

      for (const [aspect, keywords] of Object.entries(ASPECT_KEYWORDS) as [Aspect, string[]][]) {
        const mentioned = keywords.some(kw => sl.includes(kw));
        if (!mentioned) continue;

        const sentiment = sentimentOfSentence(sentence);
        counts[aspect][sentiment]++;
      }
    }

    // Если весь отзыв упоминает аспект, но не через конкретное предложение —
    // учитываем общую тональность отзыва
    for (const [aspect, keywords] of Object.entries(ASPECT_KEYWORDS) as [Aspect, string[]][]) {
      if (!keywords.some(kw => lower.includes(kw))) continue;

      // Проверяем, не учли ли уже через предложения
      const alreadyCounted = sentences.some(s =>
        keywords.some(kw => s.toLowerCase().includes(kw))
      );
      if (!alreadyCounted) {
        const label = review.sentiment_label as 'positive' | 'negative' | 'neutral';
        if (label === 'positive' || label === 'negative' || label === 'neutral') {
          counts[aspect][label]++;
        }
      }
    }
  }

  const aspects: AspectSentiment[] = [];

  for (const [aspect, c] of Object.entries(counts) as [Aspect, typeof counts[Aspect]][]) {
    const total = c.positive + c.negative + c.neutral;
    if (total === 0) continue;

    // Доминирующая тональность
    let label: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (c.positive > c.negative && c.positive > c.neutral) label = 'positive';
    else if (c.negative > c.positive && c.negative > c.neutral) label = 'negative';

    aspects.push({
      aspect,
      label,
      label_ru: ASPECT_LABELS_RU[aspect],
      mentions: total,
    });
  }

  // Сортируем по количеству упоминаний
  aspects.sort((a, b) => b.mentions - a.mentions);

  return {
    aspects,
    hasAspects: aspects.length > 0,
  };
}
