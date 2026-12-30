import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/opt/node-tools/node_modules/playwright/package.json')('playwright');
const L=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
// Drawn upright; the arm leaves toward the outer (left) side, the hand sits behind the glass.
const arm=(skin,sleeve,cuff,dx=0,dy=0)=>`<g transform="translate(${dx} ${dy})">${L('M-52 96 L-108 330',skin,82)}<path d="M-85 232 L-150 504" stroke="${sleeve}" stroke-width="122"/><g transform="translate(-84 226) rotate(13.5)"><rect x="-74" y="-20" width="148" height="42" rx="21" fill="${cuff}"/></g></g>`;
const tumbler=`<path d="M-72 -128h144l-15 246q-2 18-20 18h-74q-18 0-20-18z" fill="#fff"/><path d="M-64 -66h128l-11 178q-2 14-16 14h-74q-14 0-16-14z" fill="#FF6A4F"/><path d="M30 -66h34l-11 178q-2 14-16 14h-19z" fill="#E04A31"/>
 <rect x="-44" y="-50" width="40" height="40" rx="8" fill="#FFA794" transform="rotate(14 -24 -30)"/>
 ${L('M16-70 34-178','#1E6F98',13)}<circle cx="-66" cy="-126" r="42" fill="#FF8A3D"/><circle cx="-66" cy="-126" r="31" fill="#FFE0AE"/>${L('M-66-155v58M-95-126h58','#FF8A3D',6)}`;
const left=(s,d)=>`${arm(s,'#14805A','#0D5E41')}
 <path d="M-20 -8c-60-8-98 22-98 74 0 50 34 74 84 74h40v-148z" fill="${s}"/>
 ${[-2,34,70,104].map((y,i)=>L(`M66 ${y} h${[14,16,14,8][i]}`,s,33)).join('')}
 ${tumbler}
 ${[-2,34,70,104].map((y,i)=>L(`M${[52,48,48,46][i]} ${y} h${[26,30,26,22][i]}`,s,31)).join('')}
 ${L('M-88 74 Q-62 28 -22 10',s,42)}${L('M-66 84 Q-44 46 -12 32',d,6)}`;
const wine=`<path d="M-9 30h18v170h-18z" fill="#fff"/><ellipse cx="0" cy="204" rx="62" ry="15" fill="#fff"/>`;
const bowl=`<clipPath id="b"><path d="M-66 -146h132q22 176-66 184-88-8-66-184z"/></clipPath><path d="M-74 -156h148q26 194-74 202-100-8-74-202z" fill="#fff"/><g clip-path="url(#b)"><rect x="-100" y="-62" width="200" height="120" fill="#A3203F"/><path d="M28-62h80v120H-10q38-40 38-120z" fill="#7F1530"/></g>${L('M-48-128q-6 34-2 52','#EFE3D2',10)}`;
const right=(s,d)=>`${arm(s,'#1E6F98','#154F6E',-2,2)}
 <path d="M10 50c-70-14-118 14-118 66 0 48 34 74 84 74h34z" fill="${s}"/>${wine}${bowl}
 ${[78,112,144].map((y,i)=>L(`M-58 ${y} H${[30,26,18][i]}`,s,34)).join('')}${[95,128].map((y,i)=>L(`M-40 ${y} H${[24,16][i]}`,d,5)).join('')}
 ${L('M-76 88 Q-52 58 -16 58',s,36)}`;
const spark=L('M322 52v44M248 74l20 36M396 74l-20 36','#fff',15);
const art=`<rect width="640" height="640" fill="#FFC72C"/><g transform="translate(224 280) rotate(17)">${left('#EDB087','#CC8157')}</g><g transform="translate(422 278) scale(-1 1) rotate(17)">${right('#A9653F','#84482A')}</g>${spark}`;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}),p=await b.newPage({viewport:{width:640,height:640}});
await p.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">${art}</svg>`);await p.screenshot({path:'wine.png'});
const u=`data:image/png;base64,${fs.readFileSync('wine.png').toString('base64')}`;
await p.setViewportSize({width:800,height:660});await p.setContent(`<style>body{margin:10px;display:flex;gap:20px;align-items:center}img{border-radius:50%}</style><img width=640 src="${u}"><img width=48 src="${u}">`);await p.screenshot({path:'check.png'});await b.close();
