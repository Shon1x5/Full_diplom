import { Tokenizer } from './tokenizer';
import { redisClient } from '../config/redis';
import { SentimentResult } from '../types';

export class SentimentAnalyzer {
  private static readonly POSITIVE_KEY = 'dict:positive';
  private static readonly NEGATIVE_KEY = 'dict:negative';
  private static readonly INTENSIFIERS_KEY = 'dict:intensifiers';
  private static readonly NEGATIONS_KEY = 'dict:negations';
  
  private static readonly NEUTRAL_THRESHOLD = 0.1;
  
  static async analyze(text: string): Promise<SentimentResult> {
    const words = Tokenizer.extractWords(text);
    
    let score = 0;
    let negationMultiplier = 1;
    let intensifierMultiplier = 1;
    
    const positiveWords: string[] = [];
    const negativeWords: string[] = [];
    const intensifiers: string[] = [];
    const negations: string[] = [];
    
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      
      // Проверяем отрицания
      if (await this.isNegation(word)) {
        negationMultiplier *= -1;
        negations.push(word);
        continue;
      }
      
      // Проверяем усилители
      if (await this.isIntensifier(word)) {
        const intensifierValue = await this.getIntensifierValue(word);
        intensifierMultiplier *= intensifierValue;
        intensifiers.push(word);
        continue;
      }
      
      // Проверяем позитивные слова
      const positiveScore = await this.getPositiveScore(word);
      if (positiveScore !== 0) {
        const wordScore = positiveScore * intensifierMultiplier * negationMultiplier;
        score += wordScore;
        positiveWords.push(word);
        intensifierMultiplier = 1;
        continue;
      }
      
      // Проверяем негативные слова
      const negativeScore = await this.getNegativeScore(word);
      if (negativeScore !== 0) {
        const wordScore = negativeScore * intensifierMultiplier * negationMultiplier;
        score += wordScore;
        negativeWords.push(word);
        intensifierMultiplier = 1;
        continue;
      }
      
      // Сбрасываем множители
      if (!await this.isIntensifier(word) && !await this.isNegation(word)) {
        negationMultiplier = 1;
        intensifierMultiplier = 1;
      }
    }
    
    // Нормализуем score от -1 до 1
    score = Math.max(-1, Math.min(1, score / 5));
    
    let label: 'positive' | 'negative' | 'neutral';
    let confidence: number;
    
    if (Math.abs(score) < SentimentAnalyzer.NEUTRAL_THRESHOLD) {
      label = 'neutral';
      confidence = 1 - Math.abs(score);
    } else {
      label = score > 0 ? 'positive' : 'negative';
      confidence = Math.abs(score);
    }
    
    return {
      score,
      label,
      confidence,
      details: {
        positiveWords,
        negativeWords,
        intensifiers,
        negations
      }
    };
  }
  
  private static async isNegation(word: string): Promise<boolean> {
    const exists = await redisClient.hGet(this.NEGATIONS_KEY, word);
    return exists !== null;
  }
  
  private static async isIntensifier(word: string): Promise<boolean> {
    const value = await redisClient.hGet(this.INTENSIFIERS_KEY, word);
    return value !== null;
  }
  
  private static async getIntensifierValue(word: string): Promise<number> {
    const value = await redisClient.hGet(this.INTENSIFIERS_KEY, word);
    return value ? parseFloat(value) : 1;
  }
  
  private static async getPositiveScore(word: string): Promise<number> {
    const value = await redisClient.hGet(this.POSITIVE_KEY, word);
    return value ? parseFloat(value) : 0;
  }
  
  private static async getNegativeScore(word: string): Promise<number> {
    const value = await redisClient.hGet(this.NEGATIVE_KEY, word);
    return value ? parseFloat(value) : 0;
  }
}