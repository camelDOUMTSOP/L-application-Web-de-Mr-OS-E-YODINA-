import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppBindings, Env } from './env';
import { HttpError, errorBody } from './lib/errors';
import { log } from './lib/logger';
import { apiSecureHeaders, noStore } from './middleware/security';
import { publicRoutes } from './routes/public';
import { adminRoutes } from './routes/admin';
import { memberRoutes } from './routes/member';
import { queueEventReminders } from './repositories/contents';
import { purgeExpired } from './services/memberSession';
import { processOutbox } from './services/email';
import { syncPendingOrders } from './services/sasPayPayments';

export const app = new Hono<AppBindings>();

app.use('*', apiSecureHeaders, noStore);

app.route('/api/member', memberRoutes);
app.route('/api', publicRoutes);
app.route('/api/admin', adminRoutes);

app.notFound((c) => c.json(errorBody(new HttpError(404, 'not_found', 'Not found')), 404));

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json(errorBody(err), err.status as ContentfulStatusCode);
  }
  // Pas de détail interne ni de donnée personnelle dans les logs ni dans la réponse.
  log.error('unhandled_error', { name: err.name, path: c.req.path });
  return c.json(errorBody(new HttpError(500, 'internal_error', 'Internal error')), 500);
});

export default {
  fetch: app.fetch,
  /** Paiements en attente, reprise des emails en échec, rappels d'événements, sessions expirées. */
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(syncPendingOrders(env).finally(() => processOutbox(env)));
    ctx.waitUntil(queueEventReminders(env.DB).finally(() => purgeExpired(env.DB)));
  },
} satisfies ExportedHandler<Env>;
