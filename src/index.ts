// Front Worker entry. Deliberately thin: a plain Worker request on the Free
// plan is capped at 10ms CPU — far too little for the EVM — so this just
// forwards everything into a sandbox Durable Object, which gets a 30s CPU
// budget on every plan (Free included) and owns all state + execution.
//
// One Worker per deployment (one upstream -> one sandbox chain), so a fixed DO
// name is used. The DO reads its config from `env` in its constructor. A
// deployment binds exactly one of EVM_SANDBOX (an EVM chain) or BTC_SANDBOX (a
// Bitcoin chain); both classes are exported so the shared migration list in
// wrangler.toml resolves in every environment.
//
// Crawlers are turned away here, before the DO. The explorer pages link to
// every real address and transaction upstream, so a crawler never runs out of
// pages, and each page it fetches keeps the DO awake and costs upstream
// fetches. A sandbox has nothing worth indexing.

import { EvmSandbox } from './do/sandbox_do'
import { BtcSandbox } from './btc/sandbox_do'
import type { Env } from './types'

export { EvmSandbox, BtcSandbox }

const ROBOTS_TXT = 'User-agent: *\nDisallow: /\n'
const CRAWLER_UA = /bot\b|bot\/|crawler|spider|slurp|scrapy|facebookexternalhit|bingpreview|headlesschrome/i

export function isCrawler(userAgent: string | null): boolean {
  return !!userAgent && CRAWLER_UA.test(userAgent)
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === '/robots.txt') {
      return new Response(ROBOTS_TXT, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' } })
    }
    if (isCrawler(request.headers.get('User-Agent'))) {
      return new Response('crawlers are not allowed on this sandbox\n', {
        status: 403,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' },
      })
    }

    const ns = env.BTC_SANDBOX ?? env.EVM_SANDBOX
    if (!ns) {
      return new Response('no sandbox Durable Object binding (EVM_SANDBOX or BTC_SANDBOX)', { status: 500 })
    }
    const id = ns.idFromName('fakereum')
    const stub = ns.get(id)
    const res = await stub.fetch(request)
    // Keep anything that slips past the UA check out of search indexes.
    if (res.status === 101) return res
    const out = new Response(res.body, res)
    out.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return out
  },
}
