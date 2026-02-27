export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

const currentLevel = process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG;

export const logger = {
  debug: (...args: any[]) => {
    if (currentLevel <= LogLevel.DEBUG) {
      console.log('\x1b[36m[DEBUG]\x1b[0m', ...args);
    }
  },
  
  info: (...args: any[]) => {
    if (currentLevel <= LogLevel.INFO) {
      console.log('\x1b[32m[INFO]\x1b[0m', ...args);
    }
  },
  
  warn: (...args: any[]) => {
    if (currentLevel <= LogLevel.WARN) {
      console.log('\x1b[33m[WARN]\x1b[0m', ...args);
    }
  },
  
  error: (...args: any[]) => {
    if (currentLevel <= LogLevel.ERROR) {
      console.log('\x1b[31m[ERROR]\x1b[0m', ...args);
    }
  }
};