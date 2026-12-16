import { SERVER_PROTOCOL_VERSION } from '@ngl/engines';
import { authenticateRequest } from './auth/session';
import type { Env } from './env';
import { errorJson, json } from './http';
import { isQuotaError, quotaExceededHttpResponse } from './quota';
import { applySecurityHeaders, isAllowedWsOrigin } from './security';
import { RoomDO } from './room/RoomDO';
import { handleAdminRoutes } from './routes/admin';
import { handleAuthRoutes } from './routes/auth';
import { handleCapsuleRoutes } from './routes/capsules';
import { handleCardRoutes } from './routes/cards';
import { handleCustomGameRoutes } from './routes/customGames';
import { handleMemoryAlbumRoutes } from './routes/memoryAlbum';
import { handleReportRoutes } from './routes/reports';
import { handleStatsRoutes } from './routes/stats';

export { RoomDO };

const worker: ExportedHandler<Env> = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const response = await routeWorkerRequest(request, env);
    return applySecurityHeaders(response);
  },
};

async function routeWorkerRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;

  try {
      if (pathname === '/api/health' && request.method.toUpperCase() === 'GET') {
        return json({
          ok: true,
          version: env.APP_VERSION || SERVER_PROTOCOL_VERSION,
        });
      }

      if (pathname === '/ws') {
        if (!isAllowedWsOrigin(request, url)) {
          return errorJson(403, 'FORBIDDEN_ORIGIN', 'WebSocket origin mismatch');
        }
        const session = await authenticateRequest(request, env);
        if (!session) {
          return errorJson(401, 'UNAUTHORIZED', 'Authentication required for WebSocket');
        }
        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
          return errorJson(426, 'UPGRADE_REQUIRED', 'Expected WebSocket upgrade');
        }

        const deviceName =
          url.searchParams.get('deviceName')?.trim().slice(0, 64) ||
          session.deviceName ||
          'Web Browser';

        const headers = new Headers(request.headers);
        headers.set('X-NGL-User-Id', session.user.id);
        headers.set('X-NGL-Username', session.user.username);
        headers.set('X-NGL-Display-Name', session.user.displayName);
        headers.set('X-NGL-Avatar', session.user.avatar);
        headers.set('X-NGL-Device-Name', deviceName);

        const forwarded = new Request(request.url, {
          method: request.method,
          headers,
        });
        const stub = env.ROOM.get(env.ROOM.idFromName('main-room'));
        return await stub.fetch(forwarded);
      }

      if (pathname.startsWith('/api/')) {
        const authRes = await handleAuthRoutes(request, env, pathname);
        if (authRes) return authRes;

        const session = await authenticateRequest(request, env);
        if (!session) {
          return errorJson(401, 'UNAUTHORIZED', 'Authentication required');
        }

        const routeHandlers = [
          handleCardRoutes,
          handleCustomGameRoutes,
          handleCapsuleRoutes,
          handleMemoryAlbumRoutes,
          handleStatsRoutes,
          handleReportRoutes,
          handleAdminRoutes,
        ];

        for (const handler of routeHandlers) {
          const res = await handler(request, env, pathname, session);
          if (res) return res;
        }

        return errorJson(404, 'NOT_FOUND', `Unknown API route: ${pathname}`);
      }

      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }

      return new Response('Not Found', { status: 404 });
    } catch (err) {
      if (isQuotaError(err)) {
        return quotaExceededHttpResponse();
      }
      return errorJson(
        500,
        'INTERNAL_ERROR',
        err instanceof Error ? err.message : 'Unexpected server error'
      );
    }
}

export default worker;
