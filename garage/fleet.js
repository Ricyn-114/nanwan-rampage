// Local metres: +X forward, +Y up, +Z right. Position and rotate the returned
// group in world space. Drive its parts via group.userData.update(options).
// All clocks are in seconds. Angles are radians, speed is signed m/s.
// Vehicle options: time, speed, steer, roll, pitch, damage (0..1).
// Hero: engine/armor/ram (0..2), paint (0..4), tow, punch/nitro (0..1).
// Set showroom to true to hold tyre rotation independently of simulation time.
// Tank: aim from +X towards +Z and fire (0..1 recoil).
// Pedestrian: speed, time and tumble (0..1). Pivot at userData.centerY.
export { makeCop } from './vehicles.js'
export { makeHero } from './hero.js'
export { makeTank } from './tank.js'
export { makeCivilian } from './traffic.js'
export { makePed } from './people.js'
export { makeHeli } from './heli.js'
