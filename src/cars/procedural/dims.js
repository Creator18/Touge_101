// Shared measurements (metres-ish). Car faces +Z, ground at y = 0.
export const DIM = {
  bodyWidth: 1.8,
  cabinWidth: 1.5,
  wheelRadius: 0.36,
  wheelWidth: 0.28,
  trackHalf: 0.86, // wheel centre x
  frontAxle: 1.35,
  rearAxle: -1.3,
  archRadius: 0.43,
  // Cabin side profile [z, y]: front base, rear base, rear top, front top.
  cabin: [[0.85, 0.95], [-1.3, 0.98], [-0.9, 1.43], [0.1, 1.43]],
};
