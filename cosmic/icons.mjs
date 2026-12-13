import { PNG } from "pngjs";
import fs from "node:fs";
const rows = [
  "         a",
  "        awa",
  "        rwr",
  "       rwwwr",
  "       wbbbw",
  "      rbcjcbr",
  "      wbbcbbw",
  "    g rrwwwrr",
  "   grrrrwwwrrr",
  "  grwrrrwwwrrrw",
  " grrrrrrrwrrrrrr",
  "grrrrrrwrwrwrrrrr",
  "   rrrabrwrbarrr",
  "     bcbrwrbcb",
  "     cjc r cjc",
  "      c     c",
];
const pal = {
  g: [255, 184, 31],
  r: [248, 29, 59],
  w: [255, 239, 207],
  b: [17, 98, 192],
  a: [43, 190, 242],
  j: [255, 255, 255],
  c: [62, 252, 255],
};
for (const width of [180, 192, 512]) {
  const im = new PNG({ width, height: width });
  for (let y = 0; y < width; y++)
    for (let x = 0; x < width; x++) {
      const u = (x / width) * 26,
        v = (y / width) * 26,
        i = Math.floor((2 * Math.abs(u - 13)) / 2 + 0.5),
        j = Math.floor(v - 4.5),
        row = rows[j],
        color = pal[row?.[9 - i]];
      let f = Math.exp(-Math.hypot(u - 13, v - 14) / 6),
        h = Math.exp(-Math.hypot(Math.abs(u - 13) - 3, v - 20) / 2);
      const rgb = color
        ? color.map(
            (c) => c * (1.08 - 0.22 * ((v + 0.5) % 1) - 0.1 * ((u + 0.5) % 1)),
          )
        : [12 + 54 * f, 18 + 90 * f + 158 * h, 69 + 199 * f + 175 * h];
      im.data.set(
        [...rgb.map((c) => Math.min(255, c)), 255],
        4 * (y * width + x),
      );
    }
  fs.writeFileSync("public/icon-" + width + ".png", PNG.sync.write(im));
}
