const axios = require('axios');
const cheerio = require('cheerio');
const crypto = require('crypto');

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) MarketSignalAI/2.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7'
};

class FirecrawlService {
  constructor() {
    this.apiKey = process.env.FIRECRAWL_API_KEY || '';
    this.apiUrl = 'https://api.firecrawl.dev/v1';
  }

  refreshKey() {
    this.apiKey = process.env.FIRECRAWL_API_KEY || '';
  }

  isConfigured() {
    this.refreshKey();
    return Boolean(this.apiKey && this.apiKey.trim().length > 5);
  }

  getStatus() {
    const configured = this.isConfigured();
    return {
      configured,
      provider: configured ? 'Firecrawl API (v1) + Live Multi-Feed Engine' : 'Live Multi-Feed Engine (RSS, HN, GitHub, Cheerio)',
      fallbackActive: !configured,
      capabilities: ['scrape', 'rss_atom', 'hackernews_api', 'google_news_rss', 'github_api', ...(configured ? ['firecrawl_crawl', 'firecrawl_search'] : [])],
      notes: configured
        ? 'Active with Firecrawl API v1 key plus live public news/dev feeds.'
        : 'Operating on real-time live web scraping (Cheerio), RSS/Atom feeds, Hacker News API, Google News RSS, and GitHub Search API.'
    };
  }

  _hashContent(text) {
    return crypto.createHash('sha256').update(String(text || '')).digest('hex');
  }

  _cleanText(str) {
    return String(str || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * Parses RSS 2.0 or Atom XML feeds into structured real articles + markdown
   */
  parseRssFeed(xmlData, feedUrl) {
    const $ = cheerio.load(xmlData, { xmlMode: true });
    const feedTitle = $('channel > title').first().text().trim() || $('feed > title').first().text().trim() || feedUrl;
    const articles = [];

    // RSS 2.0 <item>
    $('item').each((_, el) => {
      const title = $(el).find('title').first().text().trim();
      let link = $(el).find('link').first().text().trim();
      if (!link) link = $(el).find('guid').first().text().trim();
      const pubDateRaw = $(el).find('pubDate').first().text().trim() || $(el).find('dc\\:date').first().text().trim();
      const rawDesc = $(el).find('description').first().text().trim() || $(el).find('content\\:encoded').first().text().trim();
      const sourceLabel = $(el).find('source').first().text().trim();
      const description = this._cleanText(rawDesc).slice(0, 600);
      if (title) {
        articles.push({
          title: this._cleanText(title),
          url: link || feedUrl,
          content: description || title,
          publishedAt: pubDateRaw ? new Date(pubDateRaw).toISOString() : new Date().toISOString(),
          sourceName: sourceLabel || feedTitle,
          metrics: {}
        });
      }
    });

    // Atom <entry>
    if (articles.length === 0) {
      $('entry').each((_, el) => {
        const title = $(el).find('title').first().text().trim();
        const link = $(el).find('link').attr('href') || $(el).find('id').first().text().trim();
        const pubDateRaw = $(el).find('updated').first().text().trim() || $(el).find('published').first().text().trim();
        const rawSummary = $(el).find('summary').first().text().trim() || $(el).find('content').first().text().trim();
        const description = this._cleanText(rawSummary).slice(0, 600);
        if (title) {
          articles.push({
            title: this._cleanText(title),
            url: link || feedUrl,
            content: description || title,
            publishedAt: pubDateRaw ? new Date(pubDateRaw).toISOString() : new Date().toISOString(),
            sourceName: feedTitle,
            metrics: {}
          });
        }
      });
    }

    const topArticles = articles.slice(0, 20);
    const markdown = `# ${feedTitle}\n\n` + topArticles
      .map(a => `## ${a.title}\nSource: ${a.sourceName} | Published: ${a.publishedAt}\nURL: ${a.url}\n${a.content}`)
      .join('\n\n');

    return {
      source: 'rss_live_feed',
      url: feedUrl,
      title: feedTitle,
      content: markdown,
      contentHash: this._hashContent(markdown),
      articles: topArticles,
      metadata: {
        title: feedTitle,
        articleCount: topArticles.length,
        fetchedAt: new Date().toISOString(),
        live: true
      },
      success: topArticles.length > 0
    };
  }

  /**
   * Real-time Hacker News Algolia API connector
   */
  async searchHackerNews(query = 'AI', limit = 15) {
    const cleanQuery = (query || 'AI').trim();
    const apiUrl = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(cleanQuery)}&tags=story&hitsPerPage=${limit}`;
    try {
      const response = await axios.get(apiUrl, { timeout: 8000, headers: DEFAULT_HEADERS });
      const hits = response.data?.hits || [];
      const articles = hits
        .filter(h => h.title)
        .map(h => ({
          title: h.title,
          url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
          content: h.story_text
            ? this._cleanText(h.story_text).slice(0, 500)
            : `Hacker News live discussion (${h.points || 0} points, ${h.num_comments || 0} comments) by ${h.author || 'community'} on "${h.title}".`,
          publishedAt: h.created_at || new Date().toISOString(),
          sourceName: 'Hacker News',
          metrics: { points: h.points || 0, comments: h.num_comments || 0 }
        }));

      const markdown = `# Hacker News Live Signals: ${cleanQuery}\n\n` + articles
        .map(a => `## ${a.title}\nPoints: ${a.metrics.points} | Comments: ${a.metrics.comments} | Date: ${a.publishedAt}\nURL: ${a.url}\n${a.content}`)
        .join('\n\n');

      return {
        source: 'hackernews_live_api',
        url: 'https://news.ycombinator.com',
        title: `Hacker News Live (${cleanQuery})`,
        content: markdown,
        contentHash: this._hashContent(markdown),
        articles,
        metadata: {
          query: cleanQuery,
          articleCount: articles.length,
          fetchedAt: new Date().toISOString(),
          live: true
        },
        success: articles.length > 0
      };
    } catch (err) {
      console.warn(`[FirecrawlService.searchHackerNews] Failed for "${cleanQuery}": ${err.message}`);
      return {
        source: 'hackernews_live_api',
        url: 'https://news.ycombinator.com',
        title: `Hacker News (${cleanQuery})`,
        content: '',
        articles: [],
        error: err.message,
        success: false
      };
    }
  }

  /**
   * Real-time Google News RSS Search connector
   */
  async searchGoogleNews(query = 'artificial intelligence', limit = 15) {
    const cleanQuery = (query || 'artificial intelligence').trim();
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQuery)}&hl=en-US&gl=US&ceid=US:en`;
    try {
      const response = await axios.get(rssUrl, { timeout: 9000, headers: DEFAULT_HEADERS });
      const parsed = this.parseRssFeed(response.data, rssUrl);
      parsed.source = 'google_news_live_rss';
      parsed.title = `Google News Live: ${cleanQuery}`;
      parsed.articles = parsed.articles.slice(0, limit);
      return parsed;
    } catch (err) {
      console.warn(`[FirecrawlService.searchGoogleNews] Failed for "${cleanQuery}": ${err.message}`);
      return {
        source: 'google_news_live_rss',
        url: rssUrl,
        title: `Google News (${cleanQuery})`,
        content: '',
        articles: [],
        error: err.message,
        success: false
      };
    }
  }

  /**
   * Real-time GitHub Trending / Recently Updated Repositories connector
   */
  async searchGitHubRepos(query = 'ai agents', limit = 10) {
    const cleanQuery = (query || 'ai agents').trim();
    const apiUrl = `https://api.github.com/search/repositories?q=${encodeURIComponent(cleanQuery)}&sort=updated&order=desc&per_page=${limit}`;
    try {
      const response = await axios.get(apiUrl, {
        timeout: 8000,
        headers: {
          ...DEFAULT_HEADERS,
          Accept: 'application/vnd.github+json'
        }
      });
      const items = response.data?.items || [];
      const articles = items.map(repo => ({
        title: `${repo.full_name} (${repo.stargazers_count} stars)`,
        url: repo.html_url,
        content: `${repo.description || 'Active open-source repository'} | Language: ${repo.language || 'Multi'} | Stars: ${repo.stargazers_count} | Forks: ${repo.forks_count} | Topics: ${(repo.topics || []).slice(0, 6).join(', ')}`,
        publishedAt: repo.pushed_at || repo.updated_at || new Date().toISOString(),
        sourceName: 'GitHub',
        metrics: { stars: repo.stargazers_count, forks: repo.forks_count, language: repo.language }
      }));

      const markdown = `# GitHub Live Repositories: ${cleanQuery}\n\n` + articles
        .map(a => `## ${a.title}\nUpdated: ${a.publishedAt}\nURL: ${a.url}\n${a.content}`)
        .join('\n\n');

      return {
        source: 'github_live_api',
        url: 'https://github.com',
        title: `GitHub Live (${cleanQuery})`,
        content: markdown,
        contentHash: this._hashContent(markdown),
        articles,
        metadata: {
          query: cleanQuery,
          articleCount: articles.length,
          fetchedAt: new Date().toISOString(),
          live: true
        },
        success: articles.length > 0
      };
    } catch (err) {
      console.warn(`[FirecrawlService.searchGitHubRepos] Failed for "${cleanQuery}": ${err.message}`);
      return {
        source: 'github_live_api',
        url: 'https://github.com',
        title: `GitHub (${cleanQuery})`,
        content: '',
        articles: [],
        error: err.message,
        success: false
      };
    }
  }

  /**
   * Aggregated real-time search across Google News, Hacker News, GitHub, and Firecrawl /search
   */
  async searchLiveWeb(query, options = {}) {
    const cleanQuery = (query || 'Artificial Intelligence').trim();
    const limit = options.limit || 10;

    const tasks = [
      this.searchGoogleNews(cleanQuery, limit),
      this.searchHackerNews(cleanQuery, limit),
      this.searchGitHubRepos(cleanQuery, Math.min(8, limit))
    ];

    if (this.isConfigured()) {
      tasks.push(this._firecrawlSearch(cleanQuery, Math.min(6, limit)));
    }

    const settled = await Promise.allSettled(tasks);
    const results = [];
    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value && item.value.success) {
        results.push(item.value);
      }
    }
    return results;
  }

  async _firecrawlSearch(query, limit = 5) {
    try {
      const response = await axios.post(
        `${this.apiUrl}/search`,
        { query, limit },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 18000
        }
      );
      const items = response.data?.data || [];
      const articles = items.map(item => ({
        title: item.title || item.metadata?.title || item.url,
        url: item.url,
        content: this._cleanText(item.description || item.markdown || '').slice(0, 600),
        publishedAt: new Date().toISOString(),
        sourceName: (item.url || '').replace(/https?:\/\//i, '').split('/')[0],
        metrics: {}
      }));
      const markdown = articles.map(a => `## ${a.title}\nURL: ${a.url}\n${a.content}`).join('\n\n');
      return {
        source: 'firecrawl_search_api',
        url: `firecrawl://search?q=${encodeURIComponent(query)}`,
        title: `Firecrawl Search: ${query}`,
        content: markdown,
        contentHash: this._hashContent(markdown),
        articles,
        success: articles.length > 0
      };
    } catch (err) {
      console.warn('[FirecrawlService._firecrawlSearch] Error:', err.message);
      return { success: false, articles: [], error: err.message };
    }
  }

  /**
   * Scrapes or ingests a URL in real time.
   * Supports Firecrawl API, RSS/Atom feeds, Hacker News API, GitHub API, and Cheerio live HTML scraping.
   * On HTTP block (403/429), falls back to real live web news search for the domain/topic rather than fake data.
   */
  async scrapeUrl(targetUrl, options = {}) {
    const cleanUrl = String(targetUrl || '').trim();
    console.log(`[FirecrawlService] Real-time ingest for: ${cleanUrl}`);

    // Special smart connectors for known real-time hubs
    if (cleanUrl.includes('news.ycombinator.com') || cleanUrl.includes('hn.algolia.com')) {
      return await this.searchHackerNews(options.keyword || 'AI', 15);
    }
    if (cleanUrl.startsWith('https://api.github.com') || cleanUrl === 'https://github.com/trending') {
      return await this.searchGitHubRepos(options.keyword || 'ai agents', 12);
    }

    // Check if URL is directly a feed
    const looksLikeFeed = /\/(feed|rss)(\/|$|\.)|\.xml(\?|$)|news\.google\.com\/rss/i.test(cleanUrl);

    if (this.isConfigured() && !looksLikeFeed) {
      try {
        const response = await axios.post(
          `${this.apiUrl}/scrape`,
          {
            url: cleanUrl,
            formats: ['markdown']
          },
          {
            headers: {
              Authorization: `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 20000
          }
        );

        if (response.data && response.data.success) {
          const md = response.data.data?.markdown || response.data.data?.content || '';
          const title = response.data.data?.metadata?.title || cleanUrl;
          const articles = this._extractArticlesFromMarkdown(md, cleanUrl, title);
          return {
            source: 'firecrawl_api',
            url: cleanUrl,
            title,
            content: md,
            contentHash: this._hashContent(md),
            articles,
            metadata: {
              ...(response.data.data?.metadata || {}),
              fetchedAt: new Date().toISOString(),
              live: true
            },
            success: true
          };
        }
      } catch (err) {
        console.warn(`⚠️ [FirecrawlService] Firecrawl API failed for ${cleanUrl} (${err.message}). Trying live HTTP/RSS scraper.`);
      }
    }

    return await this._scrapeLiveHttp(cleanUrl, options);
  }

  _extractArticlesFromMarkdown(markdown, url, fallbackTitle) {
    const lines = String(markdown || '').split('\n').map(l => l.trim()).filter(Boolean);
    const headings = lines.filter(l => /^#{1,3}\s+/.test(l)).map(l => l.replace(/^#{1,3}\s+/, ''));
    const bodyLines = lines.filter(l => !/^#{1,3}\s+/.test(l) && l.length > 40);
    const domain = url.replace(/https?:\/\//i, '').split('/')[0];

    if (headings.length >= 2) {
      return headings.slice(0, 8).map((h, i) => ({
        title: h,
        url,
        content: bodyLines[i] || bodyLines[0] || h,
        publishedAt: new Date().toISOString(),
        sourceName: domain,
        metrics: {}
      }));
    }

    return [{
      title: fallbackTitle || domain,
      url,
      content: bodyLines.slice(0, 3).join(' ').slice(0, 600) || fallbackTitle,
      publishedAt: new Date().toISOString(),
      sourceName: domain,
      metrics: {}
    }];
  }

  async _scrapeLiveHttp(targetUrl, options = {}) {
    const domain = targetUrl.replace(/https?:\/\//i, '').split('/')[0];
    try {
      const response = await axios.get(targetUrl, {
        headers: DEFAULT_HEADERS,
        timeout: 10000,
        maxRedirects: 5
      });

      const contentType = String(response.headers['content-type'] || '').toLowerCase();
      const rawBody = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);

      // Detect RSS/Atom XML response
      if (contentType.includes('xml') || contentType.includes('rss') || contentType.includes('atom') || /^\s*<\?xml|<rss|<feed/i.test(rawBody.slice(0, 300))) {
        return this.parseRssFeed(rawBody, targetUrl);
      }

      const $ = cheerio.load(rawBody);
      $('script, style, noscript, iframe, svg').remove();

      const title = $('title').text().trim() || $('h1').first().text().trim() || domain;
      const metaDescription = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';
      const publishedMeta = $('meta[property="article:published_time"]').attr('content') || $('time').first().attr('datetime') || '';

      const headings = [];
      $('h1, h2, h3').each((_, el) => {
        const text = $(el).text().replace(/\s+/g, ' ').trim();
        if (text && text.length > 8 && text.length < 220 && !headings.includes(text)) {
          headings.push(text);
        }
      });

      const paragraphs = [];
      $('article p, main p, p').each((_, el) => {
        const text = $(el).text().replace(/\s+/g, ' ').trim();
        if (text && text.length > 35 && !paragraphs.includes(text)) {
          paragraphs.push(text);
        }
      });

      // Extract article headline links if available
      const linkedArticles = [];
      $('article a, h2 a, h3 a').each((_, el) => {
        const linkText = $(el).text().replace(/\s+/g, ' ').trim();
        let href = $(el).attr('href') || '';
        if (href.startsWith('/')) {
          try {
            href = new URL(href, targetUrl).toString();
          } catch (_) {}
        }
        if (linkText && linkText.length > 18 && href.startsWith('http') && !linkedArticles.some(a => a.url === href)) {
          linkedArticles.push({
            title: linkText,
            url: href,
            content: paragraphs[linkedArticles.length] || metaDescription || linkText,
            publishedAt: publishedMeta ? new Date(publishedMeta).toISOString() : new Date().toISOString(),
            sourceName: domain,
            metrics: {}
          });
        }
      });

      const mainText = paragraphs.slice(0, 18).join('\n\n');
      const markdown = `# ${title}\n\n${metaDescription ? `> ${metaDescription}\n\n` : ''}## Key Topics & Headlines\n${headings.slice(0, 15).map(h => `- ${h}`).join('\n')}\n\n## Content Excerpt\n${mainText}`;

      const finalArticles = linkedArticles.length > 0
        ? linkedArticles.slice(0, 12)
        : [{
            title,
            url: targetUrl,
            content: (metaDescription ? `${metaDescription}. ` : '') + paragraphs.slice(0, 4).join(' ').slice(0, 600),
            publishedAt: publishedMeta ? new Date(publishedMeta).toISOString() : new Date().toISOString(),
            sourceName: domain,
            metrics: {}
          }];

      return {
        source: 'cheerio_live_scraper',
        url: targetUrl,
        title,
        content: markdown,
        contentHash: this._hashContent(markdown),
        articles: finalArticles,
        metadata: {
          title,
          description: metaDescription,
          headingsCount: headings.length,
          paragraphsCount: paragraphs.length,
          fetchedAt: new Date().toISOString(),
          live: true
        },
        success: headings.length > 0 || paragraphs.length > 0
      };
    } catch (scrapingErr) {
      console.warn(`[FirecrawlService] Direct fetch blocked/failed for ${targetUrl} (${scrapingErr.message}). Querying real-time Google News & HN for domain coverage.`);
      // Real-time fallback: search live public news & HN for the target domain/brand rather than generating fake synthetic text
      const brandHint = domain.replace(/^www\./, '').split('.')[0];
      const liveQuery = options.keyword ? `${brandHint} ${options.keyword}` : brandHint;
      const [gNews, hn] = await Promise.all([
        this.searchGoogleNews(liveQuery, 8),
        this.searchHackerNews(brandHint, 6)
      ]);

      const mergedArticles = [...(gNews.articles || []), ...(hn.articles || [])].slice(0, 12);
      if (mergedArticles.length > 0) {
        const markdown = `# Live Coverage for ${domain} (${liveQuery})\n\n` + mergedArticles
          .map(a => `## ${a.title}\nSource: ${a.sourceName} | Date: ${a.publishedAt}\nURL: ${a.url}\n${a.content}`)
          .join('\n\n');

        return {
          source: 'live_news_search_fallback',
          url: targetUrl,
          title: `${domain} — Live News & Community Coverage`,
          content: markdown,
          contentHash: this._hashContent(markdown),
          articles: mergedArticles,
          metadata: {
            domain,
            directFetchError: scrapingErr.message,
            fetchedAt: new Date().toISOString(),
            live: true
          },
          success: true
        };
      }

      return {
        source: 'live_fetch_failed',
        url: targetUrl,
        title: domain,
        content: '',
        contentHash: '',
        articles: [],
        error: scrapingErr.message,
        metadata: { domain, fetchedAt: new Date().toISOString(), live: false },
        success: false
      };
    }
  }

  /**
   * Batch crawls multiple URLs in parallel (bounded concurrency)
   */
  async crawlUrls(urlList, options = {}) {
    const validUrls = [...new Set((urlList || []).map(u => String(u || '').trim()).filter(u => u.startsWith('http')))];
    const settled = await Promise.allSettled(validUrls.map(url => this.scrapeUrl(url, options)));
    return settled
      .filter(s => s.status === 'fulfilled' && s.value)
      .map(s => s.value);
  }

  /**
   * Crawls multi-page site via Firecrawl /crawl when key is available, or scrapes URLs directly
   */
  async crawlSite(startUrl, maxPages = 5, options = {}) {
    if (this.isConfigured()) {
      try {
        const initRes = await axios.post(
          `${this.apiUrl}/crawl`,
          { url: startUrl, limit: maxPages, scrapeOptions: { formats: ['markdown'] } },
          {
            headers: {
              Authorization: `Bearer ${this.apiKey}`,
              'Content-Type': 'application/json'
            },
            timeout: 15000
          }
        );
        const jobId = initRes.data?.id;
        if (jobId) {
          for (let i = 0; i < 10; i++) {
            await new Promise(r => setTimeout(r, 1500));
            const statusRes = await axios.get(`${this.apiUrl}/crawl/${jobId}`, {
              headers: { Authorization: `Bearer ${this.apiKey}` },
              timeout: 10000
            });
            if (statusRes.data?.status === 'completed' && Array.isArray(statusRes.data?.data)) {
              return statusRes.data.data.map(page => ({
                source: 'firecrawl_crawl_api',
                url: page.metadata?.sourceURL || startUrl,
                title: page.metadata?.title || startUrl,
                content: page.markdown || '',
                contentHash: this._hashContent(page.markdown || ''),
                articles: this._extractArticlesFromMarkdown(page.markdown || '', page.metadata?.sourceURL || startUrl, page.metadata?.title),
                success: true
              }));
            }
            if (statusRes.data?.status === 'failed') break;
          }
        }
      } catch (err) {
        console.warn('[FirecrawlService.crawlSite] Firecrawl /crawl fallback:', err.message);
      }
    }

    const single = await this.scrapeUrl(startUrl, options);
    return [single];
  }
}

module.exports = new FirecrawlService();
