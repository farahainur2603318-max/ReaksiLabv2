import type { IncomingMessage, ServerResponse } from 'node:http';

export function handleSubmitEvaluationRequest(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void>;
