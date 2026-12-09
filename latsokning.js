(() => {
  const songs = [
    { title: "Blinka lilla stjärna", artist: "Traditionell", lyrics: "[C]Blinka lilla [F]stjärna [C]där,\n[F]hur jag [C]undrar [G7]var du [C]är.\n[C]Fjärran [F]lockar [C]du min [G7]syn,\n[C]lik en [F]diamant [C]i [G7]skyn.\n[C]Blinka lilla [F]stjärna [C]där,\n[F]hur jag [C]undrar [G7]var du [C]är." },
    { title: "Broder Jakob", artist: "Traditionell", lyrics: "[C]Broder Jakob, broder Jakob,\nsover du, sover du?\n[G7]Hör du inte [C]klockan, [G7]hör du inte [C]klockan?\n[C]Ding [G7]ding [C]dong, ding [G7]ding [C]dong." },
    { title: "Björnen sover", artist: "Traditionell", lyrics: "[C]Björnen sover, björnen sover\n[G7]i sitt lugna [C]bo.\nHan är inte farlig,\n[G7]bara man är varlig,\n[C]men man kan dock, men man kan dock\n[G7]honom aldrig [C]tro." }
  ];
  const normalize = value => String(value || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const results = $("searchResults");
  let searchNumber = 0;

  function addResult(fields, source, savedId) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = [fields.title, fields.artist].filter(Boolean).join(" – ");
    button.onclick = () => {
      if ($("lyrics").value.trim() && !confirm("Öppna träffen och ersätta det aktuella låtbladet?")) return;
      current = savedId;
      if (savedId) {
        for (const id of ids) {
          if ($(id).type === "checkbox") $(id).checked = fields[id];
          else $(id).value = fields[id];
        }
      } else {
        for (const id of ["title", "artist", "lyrics"]) $(id).value = fields[id] || "";
        $("original").value = $("target").value = "0";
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
    $("searchStatus").textContent = "Söker även i iTunes …";
    try {
      const response = await fetch("/api/song-search?q=" + encodeURIComponent(query));
      if (!response.ok) throw Error();
      const { songs: recordings } = await response.json();
      if (number !== searchNumber) return;
      const seen = new Set();
      for (const record of recordings) {
        const name = JSON.stringify([record.title, record.artist]);
        if (seen.has(name)) continue;
        seen.add(name);
        addResult(record, "iTunes · endast titel och artist");
      }
      $("searchStatus").textContent = results.children.length ? results.children.length + " träffar." : "Inga träffar. Prova en annan titel eller artist.";
    } catch {
      if (number === searchNumber) $("searchStatus").textContent = "iTunes kunde inte nås. Lokala träffar: " + results.children.length + ".";
    }
  };
})();
