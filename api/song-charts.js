const catalogue = "https://api.churchapps.org/commons/songs";
let cachedSongs;
let expires = 0;

async function getSongs() {
  if (cachedSongs && Date.now() < expires) return cachedSongs;
  const response = await fetch(catalogue, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw Error();
  cachedSongs = (await response.json()).filter(song => song.license === "PD" && song.hasChords);
  expires = Date.now() + 3600000;
  return cachedSongs;
}

const normalize = text => String(text || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const { id, q } = req.query;
  try {
    let payload;
    if (id !== undefined) {
      if (typeof id !== "string" || !/^[\w-]{11}$/.test(id)) return res.status(400).end();
      const response = await fetch(catalogue + "/" + id, { signal: AbortSignal.timeout(8000) });
      if (response.status === 404) return res.status(404).end();
      if (!response.ok) throw Error();
      const song = await response.json();
      const permitted = song.license === "PD" && ["print", "arrange"].every(use => song.rightsMatrix?.[use]?.allowed);
      if (!permitted || !song.chordPro?.trim() || !/\[[A-G]/.test(song.chordPro)) {
        return res.status(422).json({ error: "Ett tillgängligt ackordblad saknas för den här låten." });
      }
      payload = { title: song.title, artist: song.writer, lyrics: song.chordPro, songKey: song.songKey, attribution: song.attribution || song.writer };
    } else {
      if (typeof q !== "string" || !q.trim() || q.length > 160) return res.status(400).end();
      const terms = normalize(q.trim()).split(/\s+/);
      const songs = (await getSongs()).filter(song => terms.every(term => normalize(song.title + " " + song.writer).includes(term)));
      payload = { songs: songs.slice(0, 25).map(({ id, title, writer }) => ({ id, title, artist: writer })) };
    }
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(200).json(payload);
  } catch {
    return res.status(502).json({ error: "WorshipCommons kunde inte nås." });
  }
};
