(() => {
  "use strict";

  const ink = "#11222f", black = "#07131d", side = "#2c4150", steel = "#617885";
  const glint = "#a4b6be", bright = "#dce6e9", amber = "#edaa30", ochre = "#bd7022";
  const path = (d, fill = ink, stroke = black, width = 1.3) =>
    '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
  const edge = (d, stroke = glint, width = 1.25) => path(d, "none", stroke, width);
  const group = (transform, body) => '<g transform="' + transform + '">' + body + '</g>';
  const move = (x, y, body) => group("translate(" + x + " " + y + ")", body);
  const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");
  const axis = (x, y, rx, ry, fill = steel) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + black + '"/>';
  const pin = (x, y) => axis(x, y, 1.9, 1.9, bright);
  const label = (x, y) => move(x, y, path("M0 0h14v6H0z", amber, black, .7) + edge("M3 2h8M3 4h4", ink, .8));
  const plate = (width, height) =>
    path("M0 0h" + width + "l7 -4H7z", steel) +
    path("M0 0h" + width + "v" + height + "H0z", side) +
    path("M" + width + " 0l7 -4v" + height + "l-7 4z", ink) +
    edge("M2 1.5h" + (width - 4));
  const hose = d => edge(d, black, 5) + edge(d, steel, 1.3);
  const rails = () =>
    path("M33 39L42 5H179L190 40H181L172 13H49L42 40Z", side) +
    edge("M44 6H178M36 37L44 9") + repeat(3, i => move(69 + i * 39, 8, path("M0 0h4v33h-4z", ink))) +
    pin(47, 9) + pin(174, 9);
  const roller = (broom = false) =>
    rails() + hose("M95 46C102 6 158 -9 154 36") +
    path("M16 56L39 32H188L202 55L184 74H15Z", steel) +
    path("M16 56H176L183 76H10Z", side) + path("M15 65H180L184 73H11Z", ink) +
    path("M22 53L41 35H186L174 53Z", side) +
    repeat(5, i => move(31 + 30 * i, 0, edge("M0 52L15 37", ink, 4) + edge("M2 52L17 37", steel))) +
    label(30, 58) + label(151, 58) +
    path("M18 71H175V106H18Z", black) +
    (broom ? repeat(34, i => move(22 + i * 4.45, 72,
      path("M0 0Q-6 17 0 36L5 35Q-2 16 5 0Z", i % 4 === 0 ? amber : steel, black, .7) +
      edge("M0 2Q-4 16 2 31", bright, .6))) :
      repeat(10, i => move(23 + i * 15, 73,
        path("M-4 3L3 0L9 4L7 14L10 20L6 29L1 32L-4 29L-1 22L-5 15Z", steel) +
        path("M-5 8L2 6L6 10L3 17L-3 16Z", bright) +
        path("M0 23L7 20L9 23L6 30L2 32Z", glint) + pin(0, 12)))) +
    path("M14 56L28 60L21 86L25 105H9L6 86Z", side) + pin(16, 70) + pin(14, 97) +
    path("M174 56L190 35L202 52L213 91L197 105L174 108L169 84Z", ink) +
    path("M178 60L192 44L203 88L193 99L178 102L175 84Z", side) +
    axis(191, 81, 10, 15, black) + axis(193, 80, 7, 11, steel) + axis(194, 80, 3, 6, ink) +
    pin(186, 60) + pin(183, 95) + path("M168 106L193 103L212 91V96L194 109H166Z", steel);
  const tine = () =>
    path("M0 0H12V50L-37 88H-52L0 46Z", side) +
    path("M12 0L18 -4V52L-35 91L-52 88H-37L12 50Z", black) +
    edge("M1 1V47L-48 86") + edge("M10 50L-36 86", steel);
  const forks = () =>
    path("M58 54V12L72 0H188L204 13V54H196V17L185 7H76L66 16V54Z", ink) +
    edge("M60 48V12L72 1H188") +
    repeat(4, i => move(85 + i * 26, 5, path("M0 0H6L0 24H-6Z", side))) +
    move(52, 27, plate(150, 8)) + move(51, 68, plate(150, 9)) +
    repeat(2, i => move(61 + i * 102, 35, path("M0 0h26v32H0z", ink) + label(6, 11))) +
    move(96, 26, tine()) + move(178, 26, tine());
  const bucket = (rock, grapple) =>
    path("M42 25L176 25L205 84L27 86L10 75Z", black) +
    path("M10 75L32 19L57 24L74 90L17 101Z", side) +
    path("M35 25H177L195 78H55Z", ink) +
    move(30, 19, plate(153, 7)) + label(46, 29) +
    repeat(5, i => move(60 + i * 24, 30, path("M0 0L7 1L22 48H14Z", side))) +
    (rock ? repeat(12, i => move(42 + i * 13, 73, path("M0 0H8L-25 33H-31Z", steel))) :
      path("M51 73H199L163 102H12Z", steel) + edge("M19 99H162L188 78", glint)) +
    path("M9 100H162L183 88L176 99L157 106H7Z", glint) +
    repeat(9, i => pin(20 + i * 16, 103)) +
    path("M177 19H190L211 73L188 99L160 105L162 79Z", side) +
    path("M186 25L204 71L184 92L168 98L171 75Z", ink) +
    edge("M177 20L163 81V101") + label(179, 64) + pin(184, 35) + pin(182, 84) +
    (grapple ? repeat(2, i => move(41 + i * 77, 17,
      path("M0 6L10 -16H51L62 14H49L44 -9H16L8 8Z", side) +
      path("M13 -8L-4 20L-12 49L-2 39L10 18L24 -4Z", steel) +
      path("M54 -8L37 20L29 49L39 39L51 18L65 -4Z", steel) +
      move(4, 9, plate(46, 7)) + pin(14, -6) + pin(49, -6) + label(17, 9))) : "");
  const auger = () =>
    move(49, 8, plate(119, 9)) + move(47, 38, plate(120, 6)) +
    repeat(2, i => move(51 + i * 92, 17, path("M0 0H21V22H0Z", ink) + label(4, 7))) +
    hose("M106 21C95 -21 148 1 128 19C112 33 133 38 138 19") +
    move(87, 14, plate(40, 29)) + move(98, 43, plate(16, 9)) +
    path("M101 52H115V111L107 124L101 111Z", steel) +
    repeat(3, i => move(107, 56 + i * 17,
      path("M-6 0C-42 0 -38 15 -4 14C45 12 26 22 6 23C39 24 38 8 6 8C-35 9 -35 1 -6 0Z", side) +
      edge("M-30 7C-25 16 33 7 29 17", glint))) +
    path("M101 110L115 108L107 123Z", amber) + label(97, 24);
  const blade = () =>
    move(78, 4, plate(83, 34)) + hose("M117 38C123 -9 173 6 180 35") +
    path("M21 24H188L206 88L174 104H8Q39 70 21 24Z", side) +
    path("M28 29H178Q196 60 171 93H23Q42 67 28 29Z", amber) +
    path("M21 82L173 82L166 94H15Z", ochre) + edge("M32 31H176", bright, 3) +
    path("M10 95H173L170 104H8Z", glint) + repeat(9, i => pin(18 + i * 17, 99)) +
    path("M179 25L188 24Q209 60 180 100L169 104Q197 70 179 25Z", ink) + label(39, 37);
  const grinder = () =>
    move(89, 8, plate(106, 32)) + label(174, 14) +
    path("M102 22L163 30L99 85H44Z", side) + path("M97 53L165 23V45L100 84Z", ink) +
    hose("M79 44C77 0 136 -10 132 19") + hose("M93 37C142 1 162 2 156 33") +
    move(60, 71, repeat(14, i => group("rotate(" + i * 360 / 14 + ")",
      path("M-3 -30L-1 -42L7 -40L5 -29Z", steel))) +
      axis(0, 0, 34, 34, side) + axis(0, 0, 25, 25, steel) + axis(0, 0, 18, 18, ink) +
      axis(0, 0, 9, 9, glint) + repeat(6, i => group("rotate(" + i * 60 + ")", pin(0, 14)))) +
    path("M14 66Q17 19 68 24Q101 25 108 61H90Q54 11 30 66Z", amber);
  const drawings = {
    mulcher: roller(), forks: forks(), auger: auger(), bucket: bucket(), grinder: grinder(),
    grapple: bucket(false, true), broom: roller(true), blade: blade(), rock: bucket(true, false)
  };

  window.fitEquipment = name =>
    '<svg viewBox="0 0 238 145" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">' +
    group("matrix(1 -.115 0 1 11 29)", drawings[name]) + '</svg>';
})();
