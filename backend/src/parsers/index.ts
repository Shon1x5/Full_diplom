import { BaseParser } from './baseParser';
import { WildberriesParser } from './wildberriesParser';
import { OzonParser } from './ozonParser';
import { YandexParser } from './yandexParser';

export function getParser(marketplace: string): BaseParser {
  switch (marketplace.toLowerCase()) {
    case 'wildberries':
      return new WildberriesParser();
    case 'ozon':
      return new OzonParser();
    case 'yandex':
    case 'yandex_market':
      return new YandexParser();
    default:
      throw new Error(`Unsupported marketplace: ${marketplace}`);
  }
}

export { BaseParser, WildberriesParser, OzonParser, YandexParser };