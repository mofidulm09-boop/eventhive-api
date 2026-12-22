import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { cancelBooking, createBooking, getMyBookings } from './booking.service';

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const booking = await createBooking(req.body, req.user!.id);
    res.status(201).json({
      success: true,
      message: 'Tickets booked successfully',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};

export const getMine = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const bookings = await getMyBookings(req.user!.id);
    res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      data: bookings,
    });
  } catch (err) {
    next(err);
  }
};

export const cancel = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError(400, 'Invalid booking id');
    }
    const booking = await cancelBooking(id, req.user!.id);
    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking,
    });
  } catch (err) {
    next(err);
  }
};