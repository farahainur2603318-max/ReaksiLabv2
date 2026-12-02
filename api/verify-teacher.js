/**
 * api/verify-teacher.js
 * Vercel Serverless Function untuk verifikasi backend akses Panel Guru.
 */
import { handleVerifyTeacherRequest } from '../server/teacherAuthHandler.mjs';

export default async function handler(req, res) {
  return handleVerifyTeacherRequest(req, res);
}
