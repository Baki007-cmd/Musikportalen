(() => {
  const songs = [
    { title: "Blinka lilla stjärna", artist: "Traditionell", lyrics: "[C]Blinka lilla [F]stjärna [C]där,\n[F]hur jag [C]undrar [G7]var du [C]är.\n[C]Fjärran [F]lockar [C]du min [G7]syn,\n[C]lik en [F]diamant [C]i [G7]skyn.\n[C]Blinka lilla [F]stjärna [C]där,\n[F]hur jag [C]undrar [G7]var du [C]är." },
    { title: "Broder Jakob", artist: "Traditionell", lyrics: "[C]Broder Jakob, broder Jakob,\nsover du, sover du?\n[G7]Hör du inte [C]klockan, [G7]hör du inte [C]klockan?\n[C]Ding [G7]ding [C]dong, ding [G7]ding [C]dong." },
    { title: "Björnen sover", artist: "Traditionell", lyrics: "[C]Björnen sover, björnen sover\n[G7]i sitt lugna [C]bo.\nHan är inte farlig,\n[G7]bara man är varlig,\n[C]men man kan dock, men man kan dock\n[G7]honom aldrig [C]tro." }
  ];
  const normalize = value => String(value || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const results = $("searchResults");
  let searchNumber = 0;
  let selection = 0;

  function addResult(fields, source, savedId) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = [fields.title, fields.artist].filter(Boolean).join(" – ");
    button.onclick = async () => {
      const attempt = ++selection;
      if (fields.lrclib) {
        if (!confirm("Bekräfta att du har rätt att använda låttexten för ditt ändamål. LRCLIB:s fria API innebär inte en licens till texten.")) return;
        fields = {...fields, lyrics: fields.plainLyrics};
      } else if (fields.id && !savedId) {
        $("searchStatus").textContent = "Hämtar text och ackord …";
        try {
          const response = await fetch("/api/song-charts?id=" + encodeURIComponent(fields.id));
          const chart = await response.json();
          if (!response.ok) throw Error(chart.error || "Låtbladet kunde inte öppnas.");
          if (attempt !== selection) return;
          fields = { ...chart, lyrics: chart.lyrics + "\n\n" + (chart.attribution || chart.artist) + "\nKälla: WorshipCommons" };
          $("searchStatus").textContent = "Text och ackord har hämtats.";
        } catch (error) {
          if (attempt === selection) $("searchStatus").textContent = error.message || "Försök igen.";
          return;
        }
      }
      if ($("lyrics").value.trim() && !confirm("Öppna träffen och ersätta det aktuella låtbladet?")) return;
      current = savedId;
      if (savedId) {
        for (const id of ids) {
          if ($(id).type === "checkbox") $(id).checked = fields[id];
          else $(id).value = fields[id];
        }
      } else {
        for (const id of ["title", "artist", "lyrics"]) $(id).value = fields[id] || "";
        const root = /^([A-G][#b]?)(?:m| minor| major)?$/i.exec(fields.songKey || "C");
        const note = root ? root[1][0].toUpperCase() + root[1].slice(1) : "C";
        $("original").value = $("target").value = String(Math.max(0, sharp.indexOf(note), flat.indexOf(note)));
        $("showChords").checked = true;
      }
      render();
      $("warning").textContent = fields.lyrics ? "Låtbladet är öppet." : "Titel och artist är ifyllda. Lägg till egen eller tillåten text och ackord.";
      $(fields.lyrics ? "target" : "lyrics").focus();
    };
    item.append(button, document.createTextNode(" " + source));
    results.append(item);
  }

  $("songSearchForm").onsubmit = async event => {
    event.preventDefault();
    const number = ++searchNumber;
    const query = $("songQuery").value.trim();
    results.replaceChildren();
    if (!query) { $("searchStatus").textContent = "Ange låttitel eller artist."; return; }
    const terms = normalize(query).split(/\s+/);
    const matches = song => terms.every(term => normalize([song.title, song.artist].join(" ")).includes(term));
    for (const item of items()) {
      if (item.fields && matches(item.fields)) addResult(item.fields, "Min sparade låt", item.id);
    }
    for (const song of songs.filter(matches)) addResult(song, "Låtverkstaden · text och ackord");
    ++selection;
    $("searchStatus").textContent = "Söker i musikkatalogerna …";
    async function lookup(endpoint) {
      const response = await fetch("/api/" + endpoint + "?q=" + encodeURIComponent(query));
      if (!response.ok) throw Error();
      return (await response.json()).songs;
    }
    async function lyricsLookup() {
      const response = await fetch("https://lrclib.net/api/search?q=" + encodeURIComponent(query), {signal: AbortSignal.timeout(10000)});
      if (!response.ok) throw Error("LRCLIB kunde inte nås.");
      const data = await response.json();
      return Array.isArray(data) ? data.filter(s => typeof s.plainLyrics === "string" && s.plainLyrics.trim()).slice(0,20) : [];
    }
    const [charts, recordings, lyrics] = await Promise.allSettled([lookup("song-charts"), lookup("song-search"), lyricsLookup()]);
    if (number !== searchNumber) return;
    if (charts.status === "fulfilled") {
      for (const chart of charts.value) addResult(chart, "WorshipCommons · hämta text och ackord");
    }
    if (lyrics.status === "fulfilled") {
      const seen = new Set();
      for (const song of lyrics.value) {
        const name = normalize(song.trackName+" "+song.artistName);
        if (seen.has(name)) continue;
        seen.add(name);
        addResult({title:song.trackName,artist:song.artistName,plainLyrics:song.plainLyrics,lrclib:true}, "LRCLIB · låttext (utan ackord)");
      }
    }
    if (recordings.status === "fulfilled") {
      const seen = new Set();
      for (const record of recordings.value) {
        const name = JSON.stringify([record.title, record.artist]);
        if (seen.has(name)) continue;
        seen.add(name);
        addResult(record, "iTunes · endast titel och artist");
      }
    }
    const messages = [results.children.length ? results.children.length + " träffar." : "Inga träffar."];
    if (lyrics.status === "rejected") messages.push("LRCLIB kunde inte nås.");
    if (charts.status === "rejected") messages.push("WorshipCommons kunde inte nås.");
    if (recordings.status === "rejected") messages.push("iTunes kunde inte nås.");
    $("searchStatus").textContent = messages.join(" ");
  };
})();
