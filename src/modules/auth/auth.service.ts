import bcrypt from 'bcrypt';
import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';
import type { SignupInput } from './auth.validation';

export type UserRow = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: Date;
  updated_at: Date;
};

export const registerUser = async (input: SignupInput): Promise<UserRow> => {
  const { name, email, password } = input;
  const role = input.role ?? 'attendee';

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount !== null && existing.rowCount > 0) {
    throw new AppError(409, 'Email already registered');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query<UserRow>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );

  return result.rows[0]!;
};