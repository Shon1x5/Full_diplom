import { cleanText } from '../utils/textHelpers';

export interface Token {
  text: string;
  position: number;
  isWord: boolean;
}

export class Tokenizer {
  static tokenize(text: string): Token[] {
    const cleaned = cleanText(text);
    const tokens: Token[] = [];
    let position = 0;
    
    const words = cleaned.split(' ');
    
    for (const word of words) {
      if (word.length > 0) {
        tokens.push({
          text: word,
          position: position++,
          isWord: true
        });
      }
    }
    
    return tokens;
  }
  
  static extractWords(text: string): string[] {
    return this.tokenize(text)
      .filter(t => t.isWord)
      .map(t => t.text);
  }
}