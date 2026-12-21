import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import type { LoginInput, SignupInput } from './auth.validation';
import bcrypt from 'bcrypt';
import { pool } from '../../config/db';
import { AppError } from '../../utils/AppError';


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

type LoginRow = {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
};

export const loginUser = async (input: LoginInput) => {
  const { email, password } = input;

  const result = await pool.query<LoginRow>(
    'SELECT id, name, email, password, role FROM users WHERE email = $1',
    [email]
  );

  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password');
  }

 const options: SignOptions = {
  expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
};
  const token = jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, options);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};