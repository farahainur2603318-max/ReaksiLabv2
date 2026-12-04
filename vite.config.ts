import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { handleVerifyTeacherRequest } from './server/teacherAuthHandler.mjs';
import { handleSubmitEvaluationRequest } from './server/evaluationHandler.mjs';

function teacherAuthBackendPlugin(): Plugin {
  const attachRoute = (
    middlewares: {
      use: (
        path: string,
        fn: (
          req: Parameters<typeof handleVerifyTeacherRequest>[0],
          res: Parameters<typeof handleVerifyTeacherRequest>[1]
        ) => void
      ) => void;
    }
  ) => {
    middlewares.use('/api/verify-teacher', (req, res) => {
      void handleVerifyTeacherRequest(req, res);
    });
    middlewares.use('/api/submit-evaluation', (req, res) => {
      void handleSubmitEvaluationRequest(req, res);
    });
  };

  return {
    name: 'reaksilab-teacher-auth-backend',
    configureServer(server) {
      attachRoute(server.middlewares);
    },
    configurePreviewServer(server) {
      attachRoute(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), teacherAuthBackendPlugin()],
});
