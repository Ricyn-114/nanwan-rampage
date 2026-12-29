// Metres in the driving plane. A street frontage faces +z unless rotated.
// All props projecting over the pavement are hung above vehicle height.
export const districts = [
  {x:-64,z:-54,name:'西平码头'}, {x:0,z:-54,name:'星海影院'}, {x:64,z:-54,name:'东角工地'},
  {x:-64,z:0,name:'骑楼街'},     {x:0,z:0,name:'榕树夜市'},   {x:64,z:0,name:'顺达车行'},
  {x:-64,z:54,name:'南记茶楼'},  {x:0,z:54,name:'海滨旅社'},  {x:64,z:54,name:'东堤货场'}
];

export const solids = [];
function block(district, kind, dx, dz, w, d, h) {
  const centre = districts[district];
  solids.push({x:centre.x+dx, z:centre.z+dz, w, d, h, district, kind});
}

// Cargo yards leave a cross-island lane clear of fixed obstacles.
block(0,'fishery', -6, -10.5, 30, 11, 6);
block(0,'customs', 11,  10.5, 20, 11, 8);
block(0,'freight',-15,  12,   12,  8, 5);

block(1,'cinema', -7.5,  1, 27, 30, 11);
block(1,'studio', 18, -1,  6, 30,  8);

// The work site has two intersecting shortcuts and four corner structures.
block(2,'frame', -13, -11, 16, 10, 10);
block(2,'site',   13, -12, 16,  8,  4);
block(2,'crane',  15,  11,  9,  9,  9);
block(2,'steel', -15,  12, 12,  8,  3);

// Arcade on both sides of the starting street. The shops share party walls.
block(3,'bakery', -11, 0, 20, 32, 10);
block(3,'ice',    10,  0, 22, 32, 11);

block(4,'supper', -12, -12, 18, 8, 5);
block(4,'fish',    12, -12, 18, 8, 5);
block(4,'noodle', -12,  12, 18, 8, 5);
block(4,'fruit',   12,  12, 18, 8, 5);

block(5,'workshop',  13, 0, 16, 32, 7);
block(5,'motor',    -11,-9, 20, 14, 6);

block(6,'tea',     8, -8, 26, 16, 10);
block(6,'sundry',-13, -8, 16, 16,  7);
block(6,'post',   -4, 11, 34, 10,  7);

block(7,'hotel', -10, 0, 22, 32, 13);
block(7,'radio',  15, 0, 12, 32,  8);

block(8,'freight', 15,-11, 12, 10,  5);
block(8,'depot',   -9,-11, 24, 10,  7);
block(8,'pier',     4, 11, 34, 10,  6);
