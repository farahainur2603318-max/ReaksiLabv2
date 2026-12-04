/**
 * api/submit-evaluation.js
 * Vercel Serverless Function untuk verifikasi & penyimpanan skor evaluasi Bab 1–5.
 */
import { handleSubmitEvaluationRequest } from '../server/evaluationHandler.mjs';

export default async function handler(req, res) {
  return handleSubmitEvaluationRequest(req, res);
}
