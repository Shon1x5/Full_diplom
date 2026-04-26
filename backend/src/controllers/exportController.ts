// src/controllers/exportController.ts
import { Request, Response, NextFunction } from 'express';
import { exportService, ExportOptions } from '../services/exportService';
import { ApiError } from '../middleware/errorHandler';
import { logger } from '../utils/logger';

export class ExportController {
  /**
   * Разбираем общие query-параметры экспорта
   */
  private parseOptions(req: Request): ExportOptions {
    const options: ExportOptions = {};

    if (req.user!.role !== 'admin') {
      options.userId = req.user!.id;
    } else if (req.query.userId) {
      options.userId = parseInt(req.query.userId as string, 10);
    }

    if (req.query.productId) {
      options.productId = parseInt(req.query.productId as string, 10);
    }
    if (req.query.marketplace) {
      options.marketplace = req.query.marketplace as string;
    }
    if (req.query.sentiment) {
      const s = req.query.sentiment as string;
      if (!['positive', 'negative', 'neutral'].includes(s)) {
        throw new ApiError(400, 'sentiment: positive | negative | neutral');
      }
      options.sentiment = s as 'positive' | 'negative' | 'neutral';
    }
    if (req.query.startDate) {
      options.startDate = new Date(req.query.startDate as string);
    }
    if (req.query.endDate) {
      options.endDate = new Date(req.query.endDate as string);
    }
    if (req.query.limit) {
      options.limit = parseInt(req.query.limit as string, 10);
    }

    return options;
  }

  /**
   * GET /api/export/json
   */
  async exportJSON(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const options = this.parseOptions(req);
      const json = await exportService.exportJSON(options);

      const filename = `reviews_${Date.now()}.json`;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(json);
      logger.info(`Exported JSON: ${filename}`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/export/csv
   */
  async exportCSV(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const options = this.parseOptions(req);
      const csv = await exportService.exportCSV(options);

      const filename = `reviews_${Date.now()}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
      logger.info(`Exported CSV: ${filename}`);
    } catch (error) {
      next(error);
    }
  }
}

export const exportController = new ExportController();
