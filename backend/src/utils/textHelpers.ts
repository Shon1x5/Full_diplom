export const cleanText = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const tokenize = (text: string): string[] => {
  return cleanText(text).split(' ').filter(word => word.length > 0);
};

export const extractProductId = (url: string, marketplace: string): string | null => {
  switch (marketplace) {
    case 'wildberries':
      const wbMatch = url.match(/\/catalog\/(\d+)\/detail\.aspx/);
      return wbMatch ? wbMatch[1] : null;
    
    case 'ozon':
      const ozonMatch = url.match(/\/product\/[^/]+-(\d+)\//);
      return ozonMatch ? ozonMatch[1] : null;
    
    case 'yandex':
      const yandexMatch = url.match(/\/product--[^/]+\/(\d+)/);
      return yandexMatch ? yandexMatch[1] : null;
    
    default:
      return null;
  }
};

export const extractProductName = (html: string, marketplace: string): string | null => {
  const cheerio = require('cheerio');
  const $ = cheerio.load(html);
  
  switch (marketplace) {
    case 'wildberries':
      return $('h1[data-link="text{:selectedNomenclature}"]').text().trim() || null;
    
    case 'ozon':
      return $('h1[data-widget="webProductHeading"]').text().trim() || null;
    
    case 'yandex':
      return $('h1[data-additional-zone="title"]').text().trim() || null;
    
    default:
      return null;
  }
};

export const formatDate = (dateStr: string): Date | null => {
  try {
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
};