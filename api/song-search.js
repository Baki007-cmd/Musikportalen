module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const query = typeof req.query.q === "string" && req.query.q.trim();
  if (!query || query.length > 160) return res.status(400).json({ error: "Ange titel eller artist." });
  const url = new URL("https://itunes.apple.com/search");
  url.search = new URLSearchParams({ term: query, country: "SE", entity: "song", limit: "20" });
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw Error();
    const { results } = await response.json();
    const songs = results.filter(row => row.trackName && row.artistName)
      .map(row => ({ title: row.trackName, artist: row.artistName }));
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(200).json({ songs });
  } catch {
    return res.status(502).json({ error: "Musikkatalogen kunde inte nås." });
  }
};
