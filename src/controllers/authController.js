import bcrypt from 'bcrypt';
import createHttpError from 'http-errors';
import { isValidObjectId } from 'mongoose';
import Handlebars from 'handlebars';
import jwt from 'jsonwebtoken';
import { readFile } from 'node:fs/promises';
import { User } from '../models/user.js';
import { Session } from '../models/session.js';
import { createSession, setSessionCookies } from '../services/auth.js';
import { sendEmail } from '../utils/sendMail.js';

const clearSessionCookies = (res) => {
  const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
  };

  res.clearCookie('sessionId', cookieOptions);
  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
};

export const registerUser = async (req, res, next) => {
  try {
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      throw createHttpError(400, 'Email in use');
    }

    const password = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({ ...req.body, password });
    const session = await createSession(user._id);
    setSessionCookies(res, session);

    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    const passwordIsValid = user
      ? await bcrypt.compare(req.body.password, user.password)
      : false;

    if (!passwordIsValid) {
      throw createHttpError(401, 'Invalid credentials');
    }

    await Session.deleteMany({ userId: user._id });
    const session = await createSession(user._id);
    setSessionCookies(res, session);

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

export const refreshUserSession = async (req, res, next) => {
  try {
    const { sessionId, refreshToken } = req.cookies ?? {};
    const session = isValidObjectId(sessionId) && refreshToken
      ? await Session.findOne({ _id: sessionId, refreshToken })
      : null;

    if (!session) {
      throw createHttpError(401, 'Session not found');
    }

    if (session.refreshTokenValidUntil <= new Date()) {
      await Session.deleteOne({ _id: session._id });
      clearSessionCookies(res);
      throw createHttpError(401, 'Session token expired');
    }

    await Session.deleteOne({ _id: session._id });
    const newSession = await createSession(session.userId);
    setSessionCookies(res, newSession);

    res.status(200).json({ message: 'Session refreshed' });
  } catch (error) {
    next(error);
  }
};

export const logoutUser = async (req, res, next) => {
  try {
    const { sessionId } = req.cookies ?? {};
    if (isValidObjectId(sessionId)) {
      await Session.findByIdAndDelete(sessionId);
    }

    clearSessionCookies(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const requestResetEmail = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      res.status(200).json({
        message: 'Password reset email sent successfully',
      });
      return;
    }

    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET,
      { subject: user._id.toString(), expiresIn: '15m' },
    );
    const frontendDomain = process.env.FRONTEND_DOMAIN?.replace(/\/+$/, '');
    if (!frontendDomain) {
      throw new Error('FRONTEND_DOMAIN is not configured');
    }

    const resetPasswordUrl = `${frontendDomain}/reset-password?token=${encodeURIComponent(token)}`;
    const templateSource = await readFile(
      new URL('../templates/reset-password-email.html', import.meta.url),
      'utf8',
    );
    const html = Handlebars.compile(templateSource)({
      username: user.username,
      resetPasswordUrl,
    });

    try {
      await sendEmail({
        from: process.env.SMTP_FROM,
        to: user.email,
        subject: 'Reset your password',
        html,
      });
    } catch {
      throw createHttpError(
        500,
        'Failed to send the email, please try again later.',
      );
    }

    res.status(200).json({
      message: 'Password reset email sent successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    let payload;
    try {
      payload = jwt.verify(req.body.token, process.env.JWT_SECRET);
    } catch {
      throw createHttpError(401, 'Invalid or expired token');
    }

    if (
      typeof payload !== 'object' ||
      !payload.sub ||
      !payload.email ||
      !isValidObjectId(payload.sub)
    ) {
      throw createHttpError(401, 'Invalid or expired token');
    }

    const user = await User.findOne({ _id: payload.sub, email: payload.email });
    if (!user) {
      throw createHttpError(404, 'User not found');
    }

    user.password = await bcrypt.hash(req.body.password, 10);
    await user.save();

    res.status(200).json({ message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
};
