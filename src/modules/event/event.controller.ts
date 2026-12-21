import type { NextFunction, Request, Response } from 'express';
import { createEvent } from './event.service';

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const event = await createEvent(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  } catch (err) {
    next(err);
  }
};