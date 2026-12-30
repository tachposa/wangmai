// Eight flat covers, 800 x 400. scripts/covers.mjs turns them into the PNGs that LINE cards need.
const S = {
  hotpot: ['#F2543D', `<circle cx="640" cy="70" r="150" fill="#FF7A5C"/>
    <path d="M0 330h800v70H0z" fill="#B9301F"/><ellipse cx="400" cy="338" rx="250" ry="22" fill="#8F2216"/>
    <path d="M205 190h390c0 95-60 146-125 146H330c-65 0-125-51-125-146z" fill="#2B2622"/><path d="M470 336c65 0 125-51 125-146h-60c0 90-40 146-95 146z" fill="#171310"/>
    <path d="M150 205h70v30h-45q-25 0-25-30zM650 205h-70v30h45q25 0 25-30z" fill="#171310"/>
    <ellipse cx="400" cy="190" rx="195" ry="42" fill="#4A423B"/><ellipse cx="400" cy="192" rx="172" ry="32" fill="#FFC72C"/>
    <circle cx="330" cy="188" r="25" fill="#FFF6E3"/><circle cx="330" cy="188" r="11" fill="#FF9B86"/><path d="M388 176q34-28 62 4-26 30-62-4z" fill="#2F9E5B"/><circle cx="492" cy="193" r="21" fill="#F7A58F"/><path d="M400 210q22-16 46 0-22 14-46 0z" fill="#FFF6E3"/>
    <path d="M520 60 440 186M560 72 462 190" stroke="#FFE3A8" stroke-width="13" stroke-linecap="round"/>
    <path d="M300 130q-24-26 0-50t0-50M370 116q-24-26 0-50t0-50" stroke="#FFD9CF" stroke-width="13" stroke-linecap="round" fill="none"/>`],
  drinks: ['#14645A', `<circle cx="400" cy="210" r="185" fill="#1C7F72"/><path d="M0 340h800v60H0z" fill="#0C443D"/>
    <g transform="rotate(-9 300 230)"><path d="M225 100h150l-16 240H241z" fill="#E9F7F2"/><path d="M231 170h138l-11 160H242z" fill="#FF8A3D"/><path d="M325 170h44l-11 160h-33z" fill="#EE6F22"/><rect x="256" y="190" width="42" height="42" rx="8" fill="#FFC79B" transform="rotate(14 277 211)"/><rect x="292" y="238" width="42" height="42" rx="8" fill="#FFC79B" transform="rotate(-12 313 259)"/><path d="M340 40 312 200" stroke="#FFC72C" stroke-width="12" stroke-linecap="round"/></g>
    <g transform="rotate(9 500 230)"><path d="M425 100h150l-16 240H441z" fill="#E9F7F2"/><path d="M430 150h140l-13 180H443z" fill="#FFC72C"/><path d="M526 150h44l-13 180h-31z" fill="#F0AE0C"/><path d="M426 128q22-34 50-14 28-24 52 0 34-8 46 26v18H428z" fill="#FFF"/></g>
    <path d="M400 34v36M356 46l14 30M444 46l-14 30" stroke="#FFC72C" stroke-width="11" stroke-linecap="round"/>`],
  coffee: ['#F6C9BE', `<circle cx="180" cy="110" r="70" fill="#FFF1EA"/><path d="M0 320h800v80H0z" fill="#C9705B"/>
    <ellipse cx="400" cy="330" rx="230" ry="24" fill="#9F4E3C"/><ellipse cx="395" cy="318" rx="200" ry="22" fill="#FFF"/>
    <path d="M545 180h34a48 48 0 0 1 0 96h-50" stroke="#FFF" stroke-width="24" fill="none"/>
    <path d="M250 150h300c0 104-50 166-105 166h-90c-55 0-105-62-105-166z" fill="#FFF"/><path d="M445 316c55 0 105-62 105-166h-55c0 100-30 166-80 166z" fill="#EBDDD5"/>
    <ellipse cx="400" cy="150" rx="150" ry="30" fill="#EBDDD5"/><ellipse cx="400" cy="153" rx="130" ry="22" fill="#6B3A2B"/><path d="M400 168c-36-10-34-26-14-26 9 0 14 6 14 6s5-6 14-6c20 0 22 16-14 26z" fill="#F3D9C4"/>
    <path d="M365 104q-20-22 0-42t0-42M435 104q-20-22 0-42t0-42" stroke="#FFF" stroke-width="12" stroke-linecap="round" fill="none"/>`],
  movie: ['#2B3A8C', `<path d="M400-20 60 400h680z" fill="#3C4DAE"/><path d="M0 350h800v50H0z" fill="#1B2560"/>
    <g fill="#FFE9A8"><circle cx="318" cy="128" r="36"/><circle cx="372" cy="96" r="42"/><circle cx="434" cy="94" r="42"/><circle cx="488" cy="128" r="36"/></g><g fill="#FFC72C"><circle cx="346" cy="136" r="34"/><circle cx="404" cy="126" r="40"/><circle cx="460" cy="138" r="34"/></g>
    <path d="M285 150h230l-28 216H313z" fill="#FFF"/><path d="M285 150h46l8 216h-26zM377 150h46v216h-46zM469 150h46l-28 216h-26z" fill="#F2543D"/><path d="M285 150h230l-3 22H288z" fill="#000" opacity=".12"/>
    <g transform="rotate(-14 165 250)"><rect x="85" y="205" width="160" height="86" rx="10" fill="#FFC72C"/><circle cx="85" cy="248" r="15" fill="#3547A3"/><circle cx="245" cy="248" r="15" fill="#3547A3"/><path d="M205 214v68" stroke="#C98E00" stroke-width="5" stroke-dasharray="9 8"/></g>
    <circle cx="635" cy="235" r="66" fill="#E8ECFF"/><circle cx="635" cy="235" r="14" fill="#2B3A8C"/><g fill="#8E9BE0"><circle cx="635" cy="196" r="17"/><circle cx="635" cy="274" r="17"/><circle cx="596" cy="235" r="17"/><circle cx="674" cy="235" r="17"/></g>`],
  karaoke: ['#E8447A', `<circle cx="400" cy="200" r="250" fill="#F0628F"/><circle cx="400" cy="200" r="165" fill="#F783A7"/>
    <g transform="rotate(38 400 200)"><path d="M362 190h76l-16 200h-44z" fill="#2B2622"/><path d="M414 190h24l-16 200h-18z" fill="#110E0C"/><rect x="350" y="166" width="100" height="34" rx="12" fill="#FFC72C"/><circle cx="400" cy="104" r="76" fill="#F4F1EA"/><path d="M400 28a76 76 0 0 1 0 152c34-40 34-112 0-152z" fill="#D2CBBE"/><path d="M336 70h128M326 104h148M336 138h128" stroke="#B5AC9B" stroke-width="6"/></g>
    <g fill="#FFF"><path d="M170 90v90a26 20 0 1 1-14-18V76l74-18v98a26 20 0 1 1-14-18V80z"/><path d="M640 250v70a22 17 0 1 1-12-15v-73l24 6q22 8 14 36-6-18-26-24z"/></g>`],
  beach: ['#5CC3E8', `<circle cx="620" cy="110" r="68" fill="#FFC72C"/><path d="M0 215h800v90H0z" fill="#1E87B8"/><path d="M0 258q50-20 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0v60H0z" fill="#38A3D1"/>
    <path d="M0 330q220-70 460-34t340 20v84H0z" fill="#FFE2A0"/><path d="M0 366q260-44 800-6v40H0z" fill="#F5CC74"/>
    <path d="M196 350q26-120-2-226l22-4q34 110 14 232z" fill="#9A6236"/><g fill="#1F8A4C"><path d="M206 124q-60-66-130-16 74-8 130 16zM206 124q-84-14-112 62 46-52 112-62zM206 124q46-76 122-36-72 0-122 36z"/></g><path d="M206 124q88-12 108 66-42-52-108-66zM206 124q-6-70 52-94-26 40-52 94z" fill="#15693A"/>
    <path d="M520 200 548 352" stroke="#FFF" stroke-width="9" stroke-linecap="round"/><path d="M400 238q20-92 116-108 96-8 142 62z" fill="#F2543D"/><path d="M452 228q8-70 64-98 52 20 78 72z" fill="#FFF"/><path d="M490 221q0-60 26-91 28 28 40 79z" fill="#F2543D"/>`],
  sport: ['#1F9A58', `<path d="M0 300h800v100H0z" fill="#157443"/><path d="M0 300h800" stroke="#FFF" stroke-width="8"/><path d="M400 300v100" stroke="#FFF" stroke-width="8"/>
    <g transform="rotate(-32 270 190)"><path d="M262 250h22v140h-22z" fill="#FFC72C"/><path d="M258 330h30v72h-30z" fill="#2B2622"/><ellipse cx="273" cy="148" rx="88" ry="110" fill="#E9F7EE"/><g stroke="#8CCBA6" stroke-width="4"><path d="M213 72v152M243 48v200M273 40v216M303 48v200M333 72v152M192 108h162M186 138h174M186 168h174M194 198h158"/></g><ellipse cx="273" cy="148" rx="88" ry="110" fill="none" stroke="#F2543D" stroke-width="15"/></g>
    <g transform="rotate(28 560 150)"><path d="M500 60h120l-32 118h-56z" fill="#FFF"/><path d="M588 178l32-118h-36l-18 118z" fill="#D9E8DE"/><path d="M530 60l12 118M560 60v118M590 60l-12 118M512 104h96" stroke="#A9C9B6" stroke-width="4"/><path d="M528 178h64v14q-32 46-64 0z" fill="#FFC72C"/></g>
    <path d="M660 250q40 10 74-4M650 284q34 8 60 0" stroke="#A7E0BF" stroke-width="9" stroke-linecap="round" fill="none"/>`],
  birthday: ['#FFC72C', `<path d="M0 330h800v70H0z" fill="#E9A400"/><circle cx="130" cy="120" r="52" fill="#F2543D"/><path d="M130 172q14 60-8 130" stroke="#8A6100" stroke-width="4" fill="none"/><circle cx="676" cy="100" r="58" fill="#1E87B8"/><path d="M676 158q-18 70 6 150" stroke="#8A6100" stroke-width="4" fill="none"/>
    <ellipse cx="400" cy="340" rx="225" ry="20" fill="#B97F00"/><ellipse cx="400" cy="330" rx="212" ry="20" fill="#FFF"/>
    <path d="M230 220h340v108H230z" fill="#E8447A"/><path d="M500 220h70v108h-70z" fill="#C92F62"/><path d="M230 220h340v26q-28 34-57 0-28 30-57 0-28 38-56 0-28 30-57 0-28 36-57 0-28 28-56 0z" fill="#FFF6E3"/>
    <path d="M285 140h230v80H285z" fill="#FFF6E3"/><path d="M465 140h50v80h-50z" fill="#EBD9B6"/><path d="M285 140h230v18q-19 24-38 0-19 28-39 0-19 22-38 0-19 26-38 0-19 22-39 0-19 24-38 0z" fill="#F783A7"/>
    <g><path d="M334 84h14v56h-14zM393 84h14v56h-14zM452 84h14v56h-14z" fill="#1E87B8"/><path d="M341 44q18 24 0 36-18-12 0-36zM400 44q18 24 0 36-18-12 0-36zM459 44q18 24 0 36-18-12 0-36z" fill="#F2543D"/></g>`],
};
export const COVERS = Object.keys(S);
export const coverColor = (id) => (S[id] ?? S.hotpot)[0];
export const coverSvg = (id) => {
  const [bg, art] = S[id] ?? S.hotpot;
  return `<svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="400" fill="${bg}"/>${art}</svg>`;
};
