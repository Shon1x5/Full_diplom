// backend/src/services/sentimentService.ts
import { SentimentAnalyzer } from '../nlp/sentimentAnalyzer';
import { Tokenizer } from '../nlp/tokenizer';
import { ContextRules } from '../nlp/contextRules';
import { DictionaryService } from './dictionaryService';
import { SentimentResult } from '../types';
import { logger } from '../utils/logger';

export class SentimentService {
  private analyzer: SentimentAnalyzer;
  private dictionaryService: DictionaryService;
  private dictionariesLoaded: boolean = false;

  constructor() {
    this.analyzer = new SentimentAnalyzer();
    this.dictionaryService = new DictionaryService();
  }

  /**
   * Инициализация анализатора (загрузка словарей)
   */
  async initialize(): Promise<void> {
    try {
      if (!this.dictionariesLoaded) {
        // Загружаем словари из Redis
        const [positive, negative, intensifiers, negations] = await Promise.all([
          this.dictionaryService.getFromRedis('positive'),
          this.dictionaryService.getFromRedis('negative'),
          this.dictionaryService.getFromRedis('intensifier'),
          this.dictionaryService.getFromRedis('negation')
        ]);

        // Преобразуем в нужный формат для анализатора
        this.analyzer.loadDictionaries({
          positive: positive.map(p => ({ word: p.word, weight: p.weight })),
          negative: negative.map(n => ({ word: n.word, weight: n.weight })),
          intensifiers: intensifiers.map(i => ({ word: i.word, weight: i.weight })),
          negations: negations.map(n => ({ word: n.word }))
        });

        this.dictionariesLoaded = true;
        logger.info('Sentiment analyzer initialized with dictionaries');
      }
    } catch (error) {
      logger.error('Failed to initialize sentiment analyzer:', error);
      throw error;
    }
  }

  /**
   * Анализ тональности одного отзыва
   */
  async analyzeText(text: string): Promise<SentimentResult> {
    await this.initialize(); // Убеждаемся, что словари загружены

    try {
      // Токенизация
      const tokens = Tokenizer.tokenize(text);
      
      // Анализ с учётом контекста
      const result = this.analyzer.analyze(tokens);
      
      logger.debug(`Analyzed text: "${text.substring(0, 50)}..." -> ${result.sentiment}`);
      
      return result;
    } catch (error) {
      logger.error('Sentiment analysis error:', error);
      throw error;
    }
  }

  /**
   * Анализ нескольких отзывов (для batch-обработки)
   */
  async analyzeBatch(texts: string[]): Promise<SentimentResult[]> {
    await this.initialize();
    
    const results: SentimentResult[] = [];
    for (const text of texts) {
      try {
        const result = await this.analyzeText(text);
        results.push(result);
      } catch (error) {
        logger.error('Error analyzing text in batch:', error);
        // Добавляем нейтральный результат для ошибочных случаев
        results.push({
          score: 0,
          sentiment: 'neutral',
          confidence: 0,
          details: { positive: 0, negative: 0, intensifiers: [], negations: [] }
        });
      }
    }
    
    return results;
  }

  /**
   * Перезагрузка словарей (после изменений)
   */
  async reloadDictionaries(): Promise<void> {
    this.dictionariesLoaded = false;
    await this.initialize();
    logger.info('Dictionaries reloaded');
  }
}