// Regenerates the MintPlus feature-summary PDF from feature-summary.html.
// Run whenever the feature set changes: node scripts/render-feature-summary.mjs
import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(__dirname, 'feature-summary.html');
const outPath = path.join(__dirname, '..', '..', 'admin', 'public', 'downloads', 'mintplus-feature-summary.pdf');

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] });
const page = await browser.newPage();
await page.goto(`file:///${source.replace(/\\/g, '/')}`, { waitUntil: 'load' });
await page.pdf({
  path: outPath,
  format: 'A4',
  printBackground: true,
  margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
});
await browser.close();
console.log('Written:', outPath);
