import {randomStream} from './drive.mjs';

// Hand-cut display lettering. Each set of strokes lives on a 100-unit grid.
// The five silhouettes and the two torn edges stay identical on any device.
const letters=[
 [35,3,132,107,[
   'M4 9H41V2L57 0V9H98L94 21H57V29H41V21H0Z',
   'M7 26H95V92L88 100H70L67 88H80V38H21V99H7Z',
   'M26 39H41L46 50H31ZM58 39H74L67 52H52Z',
   'M25 50H76V60H57V66H76V77H57V95L42 98V77H23V66H42V60H25Z'
 ]],
 [172,0,131,108,[
   'M5 3L25 10L19 24L0 15ZM4 27L23 35L17 48L0 40ZM-3 88L13 54L24 58L13 96L4 102Z',
   'M26 9H53L50 1L66 0L70 9H100L96 19H26Z',
   'M31 22H42L33 45H21ZM44 17H56V38L50 45H37L40 36H44ZM62 18H75V45H62ZM78 23L89 21L100 39L88 45Z',
   'M28 48H94V70H43L42 74H96L92 94L85 100H56L52 90H79L80 84H25L29 61H80V57H27Z'
 ]],
 [3,111,147,126,[
   'M6 24H43L45 3L63 0L60 24H99L94 41H60Q69 68 104 83L95 88L92 100Q63 89 50 59Q37 88 1 102L-2 85Q28 72 39 41H1Z'
 ]],
 [151,113,148,125,[
   'M1 7H41L39 21H25L21 35H38V91H15V96L3 98V58L-3 61L-4 44Q8 33 10 21H-1ZM16 48V78H25V48Z',
   'M42 14H61V2L76 0V14H101L94 38H79L82 27H76V42H62V27H55V52Q55 78 43 99L32 91Q42 69 42 44Z',
   'M51 40H98L95 53L80 75L102 86L94 101L69 85L50 99L43 86L59 75L51 61L61 55L70 66L80 53H51Z'
 ]],
 [301,110,143,127,[
   'M1 25H12V5L27 2V25H38L36 40H27V67L37 63V78L-1 94L-3 76L12 71V40H-1Z',
   'M34 7H101L96 23H82Q69 54 39 70L33 54Q54 41 64 23H34Z',
   'M61 42L77 31V91L72 99H61ZM82 37L103 68L92 82L76 52Z'
 ]]
];
export function drawTitle(canvas){
 const g=canvas.getContext('2d'),r=randomStream(2864);
 const black='#111820',paper='#fff4d5',rust='#b92613',red='#f6461a',amber='#ffbd21';
 const path=(s,c)=>{g.fillStyle=c;g.fill(new Path2D(s))};
 const oval=(x,y,R,c)=>{g.beginPath();g.arc(x,y,R,0,Math.PI*2);g.fillStyle=c;g.fill()};
 g.clearRect(0,0,canvas.width,canvas.height);
 g.save();g.scale(canvas.width/510,canvas.height/320);
 g.transform(1,-.087,-.162,1,55,54);
 path('M15 41L409 55L465 103L435 245L19 258L-7 204L27 122L-24 119L64 101Z',black);
 // A scorched wheel cuts through the upper right corner, at the same
 // lean as the truck's rear axle in the menu camera.
 path('M260 88L345 34L314 36L405 -5L388 16L458 -8L429 34L468 27L423 100L343 121Z',black);
 path('M276 78L366 33L343 33L394 9L380 30L442 7L414 43L451 36L411 96L336 116Z',red);
 path('M283 98L397 40L384 61L427 51L390 89L311 112Z',amber);
 g.save();g.translate(359,71);g.rotate(-.26);g.scale(1.08,1);
 oval(-8,3,53,black);oval(0,0,52,black);
 for(let i=0;i<15;i++){
    g.rotate(Math.PI*2/15);
    path('M-9 -48L-1 -50L6 -45L8 -41L1 -43Z','#586261');
 }
 oval(0,0,39,paper);oval(0,0,35,'#343d41');oval(0,0,27,black);
 for(let i=0;i<5;i++){
    g.rotate(Math.PI*.4);path('M-7 -10L-5 -34L4 -35L9 -31L5 -14Z','#e7c38d');
    path('M-7 -10L-5 -34L0 -34L0 -9Z',paper);
 }
 oval(0,0,14,black);oval(0,0,10,red);oval(0,0,5,amber);
 g.restore();
 path('M-25 74L77 59L79 82ZM-16 100L59 92L52 106Z',red);
 path('M-22 90L59 81L52 92Z',amber);
 path('M-25 249L391 235L462 256L120 260Z',black);
 path('M-13 244L441 239L337 250L23 254Z',red);
 path('M0 243L233 246L43 248Z',amber);
 const shapes=letters.map(([x,y,w,h,data])=>{
   const p=new Path2D();
   for(const key of data)p.addPath(new Path2D(key),new DOMMatrix([w/100,0,0,h/100,x,y]));
   return p;
 });
 const enamel=g.createLinearGradient(0,112,0,234);
 for(const [p,c] of [[0,'#fff89b'],[.19,'#ffdf46'],[.48,'#ffcb22'],[.5,'#ffb413'],[1,'#ff8b0d']])enamel.addColorStop(p,c);
 const ivory=g.createLinearGradient(0,8,0,104);
 ivory.addColorStop(0,'#fffff6');ivory.addColorStop(1,paper);
 g.lineJoin='bevel';
 for(const [y,w,c,x] of [[9,17,black,-3],[0,14,black,0],[9,4,rust,-3],[5,3,red,-1],[0,3.2,black,0],[0,0,null,0]]){
   g.save();g.translate(x,y);
   shapes.forEach((p,k)=>{
     if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke(p)}
     g.fillStyle=c||(k<2?ivory:enamel);g.fill(p);
   });
   g.restore();
 }
 // Raked highlights on the sign paint, two hammer nicks and road grit.
 for(let i=0;i<shapes.length;i++){
   const p=shapes[i];g.save();g.clip(p);
   g.save();g.translate(-.7,1.3);g.lineWidth=2.5;g.strokeStyle='#fff9ba99';g.stroke(p);g.restore();
   for(let j=0;j<370;j++){
     g.fillStyle=r()>.5?'#5432204d':'#fff7c777';
     g.fillRect(letters[i][0]+r()*150,letters[i][1]+r()*128,.28+r()**4*3.3,.26+r()*.97);
   }
   g.restore()
 }
 path('M423 115L416 139L408 135L396 157L402 129L407 132L408 114ZM22 145L42 151L35 146L58 143L30 140Z',black);
 path('M443 203L470 194L455 214ZM438 225L458 224L467 244Z',black);
 path('M449 205L464 199L455 211ZM445 229L455 228L461 238Z',amber);
 g.restore();
}
