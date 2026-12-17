// 把 src/ 裡「看得懂的原始碼」打包成網站實際用的檔案（放在專案最外層）。
// 網頁裡的程式會被壓縮、混淆，別人下載下來也很難看懂或改。
// 用法：npm install（第一次）→ npm run build
import {readFile, writeFile, mkdir, copyFile, readdir} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import JavaScriptObfuscator from 'javascript-obfuscator';
import {minify as minifyHtml} from 'html-minifier-terser';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const OUT = process.env.OUT_DIR ? join(ROOT, process.env.OUT_DIR) : ROOT;

const NOTICE = '© 2026 月底了⋯我要吃飯 版權所有。未經同意，請勿複製、修改或轉載本遊戲的程式、文字與美術。';

// 固定 seed，同樣的原始碼每次打包結果都一樣（GitHub 上的檢查才比對得出來）
const OBF = {
  compact: true,
  seed: 20261217,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false, // 管理後台會從外面叫遊戲裡的 window.ADMT 等全域名字，不能改名
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayIndexShift: true,
  stringArrayWrappersCount: 1,
  splitStrings: false,
  controlFlowFlattening: false, // 會讓手機跑很慢，不開
  deadCodeInjection: false,
  selfDefending: false,
  debugProtection: false,
  numbersToExpressions: false,
  simplify: true,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
};

function obfuscate(code, isModule, name) {
  try {
    return JavaScriptObfuscator.obfuscate(code, {...OBF, sourceType: isModule ? 'module' : 'script'}).getObfuscatedCode();
  } catch (e) {
    throw new Error(`${name} 的程式打包失敗：${e.message}`);
  }
}

async function buildHtml(rel) {
  let html = await readFile(join(SRC, rel), 'utf8');
  let n = 0;
  // 只處理寫在 HTML 裡的 <script>（有 src= 的外部檔案不動）
  html = html.replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g, (all, attrs = '', code) => {
    if (/\bsrc\s*=/.test(attrs) || !code.trim()) return all;
    const isModule = /type\s*=\s*["']?module/.test(attrs);
    n++;
    const out = obfuscate(code, isModule, `${rel} 第 ${n} 段`).replace(/<\/script/gi, '<\\/script');
    return `<script${attrs}>${out}</script>`;
  });
  html = await minifyHtml(html, {
    collapseWhitespace: true,
    conservativeCollapse: true,
    removeComments: true,
    minifyCSS: true,
    minifyJS: false, // 上面已處理
    keepClosingSlash: true,
  });
  html = html.replace(/^(<!doctype html>)/i, `$1<!-- ${NOTICE} -->`);
  const dest = join(OUT, rel);
  await mkdir(dirname(dest), {recursive: true});
  await writeFile(dest, html);
  console.log(`✓ ${rel}（${n} 段程式已混淆）`);
}

await buildHtml('index.html');
await buildHtml('admin/index.html');
// 這幾個檔案照原樣複製：fb.js 是 Firebase 官方套件（本來就壓縮過），其他是公開設定與版本號
for (const f of ['fb.js', 'firebase-config.js', 'version.json']) {
  await copyFile(join(SRC, f), join(OUT, f));
  console.log(`✓ ${f}（照原樣複製）`);
}
// 背景音樂（CC0 音檔）照原樣複製到 music/（說明檔 .md 不複製）
await mkdir(join(OUT, 'music'), {recursive: true});
for (const f of (await readdir(join(SRC, 'music'))).filter(f => !f.endsWith('.md')).sort()) {
  await copyFile(join(SRC, 'music', f), join(OUT, 'music', f));
  console.log(`✓ music/${f}（照原樣複製）`);
}
