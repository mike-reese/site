(() => {
  const comparison = document.getElementById("comparison");
  const choices = Array.from(comparison.querySelectorAll('input[name="stop"]'));
  const tracks = comparison.querySelectorAll(".track");
  const intervals = Array.from(document.querySelectorAll("#intervals tr"), row =>
    Array.from(row.querySelectorAll("td"), cell => Number(cell.dataset.us))
  );
  const limitsMs = [8, 3000, 6000];
  const formatMs = new Intl.NumberFormat("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const ms = us => formatMs.format(us / 1000) + " ms";
  const seconds = us => (us / 1000000).toFixed(2) + " seconds";
  const write = (id, text) => { document.getElementById(id).textContent = text; };

  function compare() {
    const stop = choices.findIndex(input => input.checked);
    const limit = limitsMs[stop];
    const [a, b] = Array.from(tracks, (track, client) => {
      let total = 0;
      intervals.forEach((row, phase) => {
        const elapsed = phase <= stop ? row[client] : 0;
        track.children[phase].style.width = (elapsed / (limit * 1000) * 100) + "%";
        total += elapsed;
      });
      return total;
    });

    write("time-a", ms(a));
    write("time-b", ms(b));
    write("middle", (limit / 2).toLocaleString("en-US"));
    write("limit", limit.toLocaleString("en-US") + " ms");
    if (stop === 0) {
      write("difference", "B got its headers " + ms(a - b) + " sooner.");
      write("meaning", "Both responses carried HTTP 200. Neither had delivered any text yet.");
    } else if (stop === 1) {
      write("difference", "B took " + seconds(b - a) + " longer to show text.");
      write("meaning", "Stopping at the headers would have made B look faster.");
    } else {
      const streamDifference = Math.round((intervals[2][0] - intervals[2][1]) / 1000);
      write("difference", "B took " + seconds(b - a) + " longer to finish.");
      write("meaning", "Once text started, B spent " + streamDifference + " ms less time streaming than A.");
    }
  }

  choices.forEach(input => input.addEventListener("change", compare));
  compare();
  comparison.hidden = false;
})();
