// Garage catalogue. Small enamel illustrations, all drawn on the same 72×54 grid.
const engine='<path fill="#abbcb8" d="M6 23h31v22H6zm13-8h22v9H19z"/><path fill="#f2592d" d="M10 20h31v10H10zm0 12h30v9H10z"/><path d="M14 19V9h11v6m8 2V9h11"/><circle cx="48" cy="29" r="18" fill="#d7ded0"/><circle cx="48" cy="29" r="11" fill="#4f6468"/><path stroke="#ffe3ab" d="m48 29 8 3m-8-3-3 8m3-8-8-3m8 3 3-8"/>';
const treads='<path d="M5 32 37 20l29 13-31 16z" fill="#26343a"/>';
const spark='<path d="M40 3 19 30h13l-3 19 23-30H39z" fill="#ffc526"/>';
const motifs={
 tires:'<circle cx="36" cy="27" r="23" fill="#32464d"/><circle cx="36" cy="27" r="14" fill="#a9b7b2"/><path d="M36 14v26M23 27h26M27 18l18 18m0-18L27 36" stroke-width="4"/><circle cx="36" cy="27" r="6" fill="#ffc238"/>',
 cooler:'<rect x="7" y="9" width="58" height="37" rx="3" fill="#7da9ab"/><path stroke="#203238" stroke-width="3" d="M14 12v31m7 0V12m7 0v31m7 0V12m7 0v31m7 0V12m7 0v31"/><path stroke="#fdaf35" d="M5 34h62M5 22h62" stroke-width="4"/>',
 shockwave:'<path d="M25 5h22v8H25zm0 36h22v8H25z" fill="#dd5534"/><path stroke="#afbab5" stroke-width="9" d="M36 12v30"/><path stroke="#ffb026" fill="none" stroke-width="5" d="m19 15 34 3-34 5 34 5-34 6 34 3"/>',
 screen:'<path fill="#65cdcd" d="M36 3 59 11V24Q59 41 36 51Q13 41 13 24V11z"/>'+spark,
 hammer:'<path d="M6 16 16 7l8 7-9 10-9-8m11 7 8-10 10 8-8 11-10-9" fill="none" stroke="#b7c5b9" stroke-width="5"/><path d="m43 4 6 9 11-4-1 11 11 5-7 7 5 13-13-2-8 10-6-9-14 2 2-10-9-8 10-6-1-11 12 3z" fill="#ffb42c"/><circle cx="45" cy="29" r="16" fill="#566369"/><path d="m30 26 28-6 3 9-31 6z" fill="#ec7b30"/><circle cx="39" cy="19" r="3.5" fill="#c0d2cf"/>',
 engine,
 armor:treads+'<path fill="#9badae" d="m9 14 29-9 24 11-6 19-21 10-20-9z"/><path fill="#e66035" d="m18 18 20-6 15 7-4 11-14 7-12-7z"/><path stroke="#ffedbc" d="m29 24 5 6 10-10"/>',
 ram:treads+'<path d="M12 10h44l11 28-26 6L4 35z" fill="#fca522"/><path d="m4 35 37 9 26-6M41 44l-3-31M9 24l12 15m-7-27 22 28M26 11l12 16m4 12 16-20m-2 20 7-9" stroke-width="5"/>',
 tow:'<path fill="#dc6230" d="M6 11h38v22H6zm0-4h8v31H6zm33 0h8v31h-8z"/><path d="M17 9 14 35m9-26-3 26m9-26-3 26m9-26-3 26m9-26-3 26" stroke="#abbab9" stroke-width="5"/><path d="M46 19h11v11c12 8 2 24-9 13l-1-8" fill="none" stroke="#fcb430" stroke-width="6"/>',
 skyhook:'<path fill="#b1c2c5" d="M13 40 41 13l10 10-29 25z"/><path d="M17 35 32 20l11 11-15 15z" fill="#e95a2d"/><path fill="#eec03c" d="M53 6 35 9l-3 11-6-12 30-6 7 24-11 5 5-8z"/><path d="M16 38Q-2 22 10 13t15 3" fill="none" stroke="#fce5aa"/>',
 sweep:'<path fill="#9fb5b4" d="M4 22h64v13H4z"/><path fill="#ffb526" d="M4 15h17v26H4zm47 0h17v26H51z"/><path d="M5 25 14 16m-8 19 13-13m34 3 9-9m-9 19 13-13"/><circle fill="#ee5126" cx="36" cy="28" r="11"/><circle fill="#fff1bd" cx="36" cy="28" r="4"/>',
 piston:'<path fill="#e55b2d" d="M11 39h51v9H11zm4-31h43v8H15z"/><path d="M24 16v23m24-23v23" stroke="#94babb" stroke-width="9"/><path d="m13 21 19 3-18 2 19 4-19 2 19 4m5-15 19 3-18 2 19 4-19 2 19 4" fill="none" stroke="#ffc227" stroke-width="3"/>',
 train:'<path fill="#b8bcae" d="M7 10h44l14 32H6z"/><path fill="#ee5726" d="M7 17h44l9 18H7z"/><path stroke-width="5" stroke="#ffe699" d="m13 20 7 6-7 6m13-12 7 6-7 6m13-12 7 6-7 6" fill="none"/>',
 jammer:'<path d="M14 32h44v15H14z" fill="#82a3a6"/><path stroke="#66dccb" stroke-width="4" d="M25 28q-11-10 0-20m-8 23Q2 18 17 5m30 23q11-10 0-20m8 23Q70 18 55 5" fill="none"/>'+spark,
 cell:'<path fill="#eb6b39" d="M12 13h48v31H12zm6-6h10v6H18zm26 0h10v6H44z"/><path fill="#365a5b" d="M16 18h40v22H16z"/><path d="M20 23h5m22 0h5m-3-3v6" stroke="#fff0ce"/>'+spark,
 flywheel:'<circle cx="36" cy="27" r="23" fill="#acb9b4"/><circle cx="36" cy="27" r="17" fill="#305958"/><path d="M36 11v32M20 27h32M25 16l22 22m0-22L25 38" stroke="#ffc449" stroke-width="4"/><circle cx="36" cy="27" r="8" fill="#ea582c"/>',
 rescue:'<path fill="#e5d8bc" d="M7 17h58v28H7zM25 8h22v9H25z"/><path fill="#e14925" d="M31 21h10v6h7v9h-7v6H31v-6h-7v-9h7z"/>',
 charge:'<path fill="#778d8f" d="M6 24h40v21H6zm45-5h15v26H51z"/><path fill="#ee512c" d="M10 13h9v26h-9zm11 0h9v26h-9zm11 0h9v26h-9z"/><path d="M12 10q6-9 13 0t12 0m22 9V3" fill="none" stroke="#ddc8a2"/><path fill="#ffc847" d="M6 23h40v7H6z"/><circle fill="#ed5126" cx="58.5" cy="28" r="4"/>',
 coil:'<path fill="#e7462a" d="M13 8h14v19a9 9 0 0 0 18 0V8h14v19a23 23 0 0 1-46 0z"/><path fill="#d4e2d7" d="M13 6h14v13H13zm32 0h14v13H45z"/><path fill="none" stroke="#8fedee" d="m34 4 6 7-8 4 5 7"/>',
 rocket:'<path fill="#f05426" d="m23 36-18 6 6-12-8 1 16-12z"/><path fill="#ffcf37" d="m21 32-10 5 9-14z"/><path fill="#abbdbb" d="m16 15 38-6 14 12-10 16-37 3z"/><path fill="#ef5023" d="m47 10 13-1 10 11-8 15-11 1z"/><path stroke-width="4" d="m23 16 5 21m4-22 5 22"/>'
};
export function drawPart(key){
 return '<svg viewBox="0 0 72 54" aria-hidden="true" stroke="#152027" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+motifs[key]+'</svg>';
}
