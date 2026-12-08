import { describe, expect, it } from 'vitest'
import { isCrawler } from '../src/index'

describe('isCrawler', () => {
  it('matches the crawlers seen on the sandboxes', () => {
    for (const ua of [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Reflectionbot/1.0; +https://reflection.ai/bot) Chrome/151.0.0.0 Safari/537.36',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (compatible; YandexBot/3.0)',
    ]) {
      expect(isCrawler(ua), ua).toBe(true)
    }
  })

  it('lets browsers, wallets and tooling through', () => {
    for (const ua of [
      null,
      '',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
      'curl/8.6.0',
      'node',
      'python-requests/2.32.3',
      'bitcoinjs-lib',
    ]) {
      expect(isCrawler(ua), String(ua)).toBe(false)
    }
  })
})
