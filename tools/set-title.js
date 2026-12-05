'use strict';
/* 게임 타이틀을 한 번에 바꾸는 도구 — 사용자가 정한 한 단어 제목을 넣는다.
   사용: node tools/set-title.js "제목" ["부제"]
   바꾸는 곳: public/js/util.js (GAME_TITLE·GAME_SUBTITLE·GAME_TITLE_LOCKED)
              public/index.html (<title>·apple-mobile-web-app-title·description)
              public/manifest.webmanifest (name·short_name·description)
   새 제목이 확정되기 전에는 GAME_TITLE_LOCKED = false 이고, 배포하지 않는다. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const title = process.argv[2];
const subtitle = process.argv[3] || '단풍마을의 마지막 소절';

if (!title) {
  console.error('사용: node tools/set-title.js "제목" ["부제"]');
  process.exit(1);
}
/* 한 단어 제목 규칙 — 공백 없이 2~8자 (공백이 있으면 경고만) */
if (/\s/.test(title)) console.warn(`[주의] 제목에 공백이 있습니다: "${title}"`);
if (title.length > 10) console.warn(`[주의] 제목이 깁니다(${title.length}자): "${title}"`);

const utilPath = path.join(root, 'public/js/util.js');
let util = fs.readFileSync(utilPath, 'utf8');
util = util.replace(/const GAME_TITLE = '[^']*';/, `const GAME_TITLE = '${title}';`);
util = util.replace(/const GAME_SUBTITLE = '[^']*';/, `const GAME_SUBTITLE = '${subtitle}';`);
util = util.replace(/const GAME_TITLE_LOCKED = (true|false);/, 'const GAME_TITLE_LOCKED = true;');
fs.writeFileSync(utilPath, util);

const htmlPath = path.join(root, 'public/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/<title>[^<]*<\/title>/, `<title>${title} — ${subtitle}</title>`);
html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${subtitle}을 찾아 떠나는 2D 횡스크롤 웹 RPG · ${title}$2`);
html = html.replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*(")/, `$1${title}$2`);
fs.writeFileSync(htmlPath, html);

const manPath = path.join(root, 'public/manifest.webmanifest');
const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
man.name = `${title} — ${subtitle}`;
man.short_name = title;
man.description = `${subtitle}을 찾아 떠나는 2D 횡스크롤 웹 RPG`;
fs.writeFileSync(manPath, JSON.stringify(man, null, 2) + '\n');

console.log(JSON.stringify({ ok: true, title, subtitle, files: ['public/js/util.js', 'public/index.html', 'public/manifest.webmanifest'] }));
