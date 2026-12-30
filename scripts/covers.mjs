// node scripts/covers.mjs   (needs playwright; only when a cover drawing changes)
import { createRequire } from 'node:module';
import { COVERS, coverSvg } from '../public/covers.js';
const { chromium } = createRequire(process.env.NODE_TOOLS ?? import.meta.url)('playwright');
const b = await chromium.launch({ executablePath: process.env.CHROME });
const p = await b.newPage({ viewport: { width: 1000, height: 500 } });
for (const c of COVERS) {
  await p.setContent(`<style>body{margin:0}svg{display:block;width:1000px;height:500px}</style>${coverSvg(c)}`);
  await p.screenshot({ path: new URL(`../public/covers/${c}.png`, import.meta.url).pathname });
}
await b.close();
