let cachedRouter = null;

export default async function handler(req, res) {
  try {
    if (!cachedRouter) {
      const { createRouter } = await import('../src/app.js');
      cachedRouter = createRouter();
    }
    return await cachedRouter.handle(req, res);
  } catch (err) {
    console.error('[VERCEL_HANDLER_ERROR]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        success: false,
        message: err instanceof Error ? err.message : 'Serverless function error',
        error_code: 'VERCEL_FUNCTION_ERROR',
      })
    );
  }
}
