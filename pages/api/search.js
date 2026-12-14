export default async function handler(req, res) {
  const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';

  if (!query) {
    return res.status(400).json({ error: 'Missing query parameter' });
  }

  const apiKey = process.env.GEEKFLARE_API_KEY;
  if (!apiKey) {
    console.error('[Search API] GEEKFLARE_API_KEY not configured');
    return res.status(200).json({ results: [] });
  }

  try {
    const response = await fetch('https://api.geekflare.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({ query, location: 'cn', source: 'web', limit: 10 }),
    });

    if (response.status === 402) {
      return res.status(200).json({ results: [] });
    }

    const data = await response.json();

    if (data.apiCode === 402) {
      return res.status(200).json({ results: [] });
    }
    if (!response.ok || data.apiStatus === 'failure') {
      console.error('[Search API] Geekflare request failed:', response.status);
      return res.status(502).json({ error: 'Search request failed' });
    }

    const results = Array.isArray(data.data)
      ? data.data
          .filter(result => result && typeof result.url === 'string')
          .map(result => ({
            title: typeof result.title === 'string' ? result.title : '无标题',
            url: result.url,
            content: typeof result.snippet === 'string' ? result.snippet : '',
          }))
      : [];

    return res.status(200).json({ results });
  } catch (error) {
    console.error('Search API proxy error:', error);
    return res.status(500).json({ error: 'Search request failed' });
  }
}
