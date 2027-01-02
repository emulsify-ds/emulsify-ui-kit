/** @file Assemble the same pictures used for comparisons into an offline review. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pictures } from './cases.mjs';

function escape(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function gallery(source) {
  const index = JSON.parse(readFileSync(join(source, 'index.json')));
  const shots = pictures(index);
  const out = '.visual/gallery';
  mkdirSync(join(out, 'pictures'), { recursive: true });
  const groups = new Map();
  for (const { id, label, skin, variation, width, file } of shots) {
    const { title, name } = index.entries[id];
    if (!groups.has(title)) groups.set(title, new Map());
    const rows = groups.get(title);
    const key = [name, label, variation, width + 'px'].join(' · ');
    if (!rows.has(key)) rows.set(key, []);
    const image = 'pictures/' + file;
    const png = readFileSync(join(source, image));
    const dimensions =
      'width="' +
      png.readUInt32BE(16) +
      '" height="' +
      png.readUInt32BE(20) +
      '"';
    writeFileSync(join(out, image), png);
    const caption = { air: 'Air', classic: 'Classic', none: 'Structure only' }[
      skin
    ];
    rows.get(key).push(`<figure><figcaption>${caption}</figcaption>
      <a href="${image}"><img ${dimensions} loading="lazy" alt="${escape(title + ' · ' + key + ' · ' + caption)}" src="${image}"></a></figure>`);
  }
  const sections = [...groups].sort(([a], [b]) => a.localeCompare(b));
  const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Storybook gallery</title>
<style>
body{font:1rem/1.5 system-ui;margin:0;background:#f3f5fa;color:#172743}
header{position:sticky;top:0;background:#15273b;color:white;padding:1rem 3vw;display:flex;gap:1em;flex-wrap:wrap}
select{font:inherit;max-width:100%}main{margin:2rem 3vw}section{scroll-margin-top:7rem}
h3{font-size:1rem;margin:2rem 0 .3rem}div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}
figure{margin:0}figcaption{color:#455973;margin-bottom:.4rem}img{display:block;height:auto;width:100%;background:white}
@media(max-width:45rem){div{grid-template-columns:1fr}}
</style>
<header><strong>Storybook · ${shots.length} pictures</strong>
<select aria-label="Jump to component" onchange="location.hash=this.value">
<option value="">Find a component</option>
${sections.map(([title], i) => `<option value="group-${i}">${escape(title)}</option>`).join('')}
</select></header><main><h1>Storybook gallery</h1>
${sections
  .map(
    ([title, rows], i) => `<section id="group-${i}"><h2>${escape(title)}</h2>
${[...rows].map(([key, images]) => `<h3>${escape(key)}</h3><div>${images.join('')}</div>`).join('')}</section>`,
  )
  .join('')}
</main></html>`;
  writeFileSync(join(out, 'index.html'), html);
  console.log('Open ' + out + '/index.html');
}
