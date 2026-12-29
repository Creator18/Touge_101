// The air behind a car, and before it (design/physics/133-air.md, 5e; fitted to two full-size vans towed on a dry lake).
//
//   wake(gap, side, far)     how deep in its wake a car is (0-1): gap m between bumpers, side m off its line, far m between middles
//   shove(gap, side, far)    how much a car close behind eases the one ahead (0-1)
//   sizeOf(cdA)              how big a hole a car makes in the air, by its drag area
//
// What it is worth is drive.js's (draftDrag, draftFront, draftRear, pushDrag). One rule for races and for traffic.
export const CAR = 4.4; // m, a car's length
const across = (side, far) => Math.max(0, 1 - (side / (1 + 0.06 * far)) ** 2);
export const wake = (gap, side, far) => (gap < -1 || far > 40 ? 0 : Math.exp(-Math.max(0, gap) / CAR / 2) * across(side, far));
export const shove = (gap, side, far) => (gap < -1 ? 0 : Math.max(0, 1 - Math.max(0, gap) / CAR) * across(side, far));
export const sizeOf = (cdA) => Math.min(1.6, Math.max(0.7, Math.sqrt(cdA / 0.65)));
