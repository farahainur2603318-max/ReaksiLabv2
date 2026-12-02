import type { IncomingMessage, ServerResponse } from 'node:http';

export function handleVerifyTeacherRequest(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void>;
