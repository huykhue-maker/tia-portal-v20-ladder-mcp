'use strict';

// Synthetic, one scan = 50 ms. Bit strings are hand-derived last-network
// outputs during the checked window only. No simulator constructs this oracle.
const edge = 'NO(#Sensor) & RTRIG(#Prev)';
const inhibit = ' & NC(#Returning)';
const rotate = ' => COIL(#Rotate)';
const returning = { '#Returning': true };
const sensor = { '#Sensor': true };
const toggle = 'NO(#Sensor) => COIL(#Allowed)';
const follow = 'NO(#Allowed)' + rotate;
const timer = 'NO(#Sensor) => TON(#Delay, PT=T#100ms) => COIL(#Done)';
const pulse = 'NO(#Done) & RTRIG(#Prev)';
const counted = 'NO(#Sensor) => CTU(#Counter, PV=2) => COIL(#Done)';

module.exports = [
  {
    id: 'return-rise', writer: 1, warm: [{ set: returning }], set: sensor,
    good: [edge + inhibit + rotate], bad: [edge + rotate],
    expected: '00000', faulty: '10000',
  },
  {
    id: 'return-fall', writer: 1, warm: [{ set: { ...sensor, ...returning } }], set: { '#Sensor': false },
    good: ['NO(#Sensor) & FTRIG(#Prev)' + inhibit + rotate],
    bad: ['NO(#Sensor) & FTRIG(#Prev)' + rotate],
    expected: '0000', faulty: '1000',
  },
  {
    id: 'delayed-retrigger', writer: 2, warm: [], set: { ...sensor, ...returning },
    good: [timer, pulse + inhibit + rotate], bad: [timer, pulse + rotate],
    expected: '000000', faulty: '001000',
  },
  {
    // The reversed order also delays turn-on in the warm-up (scan 1).
    // The scoped requirement concerns turn-off only (scan 3 onward).
    id: 'stale-permit', writer: 1, firstGlobalDifference: 1, warm: [{ set: sensor, run: 2 }], set: { '#Sensor': false },
    good: [toggle, follow], bad: [follow, toggle],
    expected: '0000', faulty: '1000',
  },
  {
    id: 'batch-threshold', writer: 2, warm: [], set: sensor,
    good: [counted, pulse + rotate],
    bad: [counted.replace('PV=2', 'PV=1'), pulse + rotate],
    expected: '00000', faulty: '10000',
  },
  {
    id: 'hold-on', writer: 2, warm: [{ set: returning }], set: sensor,
    good: [edge + ' => COIL(#Kick)', 'NO(#Returning)' + rotate],
    bad: [edge + ' => COIL(#Kick)', 'NO(#Returning) & NC(#Kick)' + rotate],
    expected: '11111', faulty: '01111',
  },
  {
    id: 'steady-leak', writer: 1, warm: [], set: { ...sensor, ...returning },
    good: ['NO(#Sensor)' + inhibit + rotate], bad: ['NO(#Sensor)' + rotate],
    expected: '0000', faulty: '1111',
  },
];
