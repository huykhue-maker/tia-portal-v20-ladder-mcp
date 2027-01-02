'use strict';
// Static knowledge about LAD instructions (pins, DSL names, default XML templates).
// Defaults can be overridden by "learned" signatures harvested from real exported blocks
// (see learn.js) so the generator follows what THIS TIA Portal installation really writes.

const REL = { EQ: 'Eq', NE: 'Ne', GT: 'Gt', LT: 'Lt', GE: 'Ge', LE: 'Le' };
const REL_FROM_PART = { Eq: 'EQ', Ne: 'NE', Gt: 'GT', Lt: 'LT', Ge: 'GE', Le: 'LE' };
const REL_SYM = { EQ: '==', NE: '<>', GT: '>', LT: '<', GE: '>=', LE: '<=' };

const MATH = { ADD: 'Add', SUB: 'Sub', MUL: 'Mul', DIV: 'Div', MOD: 'Mod', MIN: 'Min', MAX: 'Max', W_AND: 'And', W_OR: 'Or', W_XOR: 'Xor' };
const MATH_FROM_PART = { Add: 'ADD', Sub: 'SUB', Mul: 'MUL', Div: 'DIV', Mod: 'MOD', Min: 'MIN', Max: 'MAX', MIN: 'MIN', MAX: 'MAX', And: 'W_AND', Or: 'W_OR', Xor: 'W_XOR' };
const MATH_SYM = { ADD: '+', SUB: '-', MUL: '*', DIV: '/', MOD: 'MOD', MIN: 'MIN', MAX: 'MAX', W_AND: '&', W_OR: '|', W_XOR: '^' };
const BITWISE_ALIASES = { AND_WORD: 'W_AND', OR_WORD: 'W_OR', XOR_WORD: 'W_XOR' };
const VARIADIC_MATH = new Set(['ADD', 'MUL', 'MIN', 'MAX', 'W_AND', 'W_OR', 'W_XOR']);
const SHIFT = { SHL: 'Shl', SHR: 'Shr' };
const SHIFT_FROM_PART = { Shl: 'SHL', Shr: 'SHR' };
const mathInputs = a => a.inputs || [a.a, a.b];
const PLC_TYPES = ['Bool', 'Byte', 'Word', 'DWord', 'LWord', 'SInt', 'Int', 'DInt', 'LInt', 'USInt', 'UInt', 'UDInt', 'ULInt', 'Real', 'LReal', 'Time', 'LTime', 'Char', 'WChar', 'String', 'S5Time'];
const dataType = type => PLC_TYPES.find(t => t.toLowerCase() === String(type).toLowerCase());
const RANGE = { IN_RANGE: 'InRange', OUT_RANGE: 'OutRange' };
const RANGE_FROM_PART = { InRange: 'IN_RANGE', OutRange: 'OUT_RANGE' };
const RANGE_PINS = ['min', 'in', 'max'];
const LATCHES = {
  SR: { part: 'Sr', main: 's', secondary: 'R1' },
  RS: { part: 'Rs', main: 'r', secondary: 'S1' },
};
const LATCH_FROM_PART = { Sr: 'SR', Rs: 'RS' };

// Unary math & trig (single SrcType): FN(in, out[, Type])
const UNARY_MATH = {
  SIN: 'Sin', COS: 'Cos', TAN: 'Tan', ASIN: 'ASin', ACOS: 'ACos', ATAN: 'ATan',
  SQRT: 'Sqrt', SQR: 'Sqr', ABS: 'Abs', EXP: 'Exp', LN: 'Ln',
};
const UNARY_FROM_PART = {};
for (const [k, v] of Object.entries(UNARY_MATH)) UNARY_FROM_PART[v] = k;

// Conversion, rounding & scaling instructions (dualType parts emit both SrcType and DestType in SimaticML)
const CONV_OPS = {
  CONV: { part: 'Convert', ins: ['in'], outs: ['out'], dualType: true, defSrc: 'Int', defDest: 'Real' },
  TRUNC: { part: 'Trunc', ins: ['in'], outs: ['out'], dualType: true, defSrc: 'Real', defDest: 'DInt' },
  ROUND: { part: 'Round', ins: ['in'], outs: ['out'], dualType: true, defSrc: 'Real', defDest: 'DInt' },
  CEIL: { part: 'Ceil', ins: ['in'], outs: ['out'], dualType: true, defSrc: 'Real', defDest: 'DInt' },
  FLOOR: { part: 'Floor', ins: ['in'], outs: ['out'], dualType: true, defSrc: 'Real', defDest: 'DInt' },
  NORM_X: { part: 'Normalize', ins: ['min', 'value', 'max'], outs: ['out'], dualType: true, defSrc: 'Int', defDest: 'Real' },
  SCALE_X: { part: 'Scale_X', ins: ['min', 'value', 'max'], outs: ['out'], dualType: true, defSrc: 'Real', defDest: 'Real' },
  LIMIT: { part: 'Limit', ins: ['mn', 'in', 'mx'], outs: ['out'], dualType: false, defSrc: 'Real' },
};
const CONV_FROM_PART = {
  Norm_X: 'NORM_X',
  Scale: 'SCALE_X',
  ScaleX: 'SCALE_X',
};
for (const [k, v] of Object.entries(CONV_OPS)) CONV_FROM_PART[v.part] = k;

const COILS = {
  COIL: { part: 'Coil', neg: false, sym: '( )' },
  NCOIL: { part: 'Coil', neg: true, sym: '(/)' },
  SET: { part: 'SCoil', neg: false, sym: '(S)' },
  RESET: { part: 'RCoil', neg: false, sym: '(R)' },
};

// Timers / counters / Motion Control technology boxes: Part + Instance
const BOXES = {
  TON: { main: 'IN', flowIn: [], valIn: ['PT'], optIn: [], valOut: ['ET'], boolOut: ['Q'], flowOut: 'Q', kind: 'timer', defType: 'Time', posParams: ['PT'] },
  TOF: { main: 'IN', flowIn: [], valIn: ['PT'], optIn: [], valOut: ['ET'], boolOut: ['Q'], flowOut: 'Q', kind: 'timer', defType: 'Time', posParams: ['PT'] },
  TP: { main: 'IN', flowIn: [], valIn: ['PT'], optIn: [], valOut: ['ET'], boolOut: ['Q'], flowOut: 'Q', kind: 'timer', defType: 'Time', posParams: ['PT'] },
  TONR: { main: 'IN', flowIn: ['R'], valIn: ['PT'], optIn: [], valOut: ['ET'], boolOut: ['Q'], flowOut: 'Q', kind: 'timer', defType: 'Time', posParams: ['PT'] },
  CTU: { main: 'CU', flowIn: ['R'], valIn: ['PV'], optIn: [], valOut: ['CV'], boolOut: ['QU'], flowOut: 'QU', kind: 'counter', defType: 'Int', posParams: ['PV'] },
  CTD: { main: 'CD', flowIn: ['LD'], valIn: ['PV'], optIn: [], valOut: ['CV'], boolOut: ['QD'], flowOut: 'QD', kind: 'counter', defType: 'Int', posParams: ['PV'] },
  CTUD: { main: 'CU', flowIn: ['CD', 'R', 'LD'], valIn: ['PV'], optIn: [], valOut: ['CV'], boolOut: ['QU', 'QD'], flowOut: 'QU', kind: 'counter', defType: 'Int', posParams: ['PV'] },

  // Siemens S7-1200 / S7-1500 Motion Control Technology Instructions
  // BOXES holds the union of DSL pins across S7-1200 (v7.0) and S7-1500 (v8.0);
  // gen.js selects CPU-exact XML pins and instruction casing via motionBoxSpec().
  MC_POWER: {
    partName: 'MC_Power', main: 'en', flowIn: ['Enable'], valIn: ['Axis'], optIn: ['StartMode', 'StopMode'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Status', 'Busy', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_Power',
  },
  MC_RESET: {
    partName: 'MC_Reset', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Restart'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_Reset',
  },
  MC_HOME: {
    partName: 'MC_Home', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Position', 'Mode', 'Sensor'],
    valOut: ['ErrorID', 'ErrorInfo', 'ReferenceMarkPosition'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_Home',
  },
  MC_MOVEABSOLUTE: {
    partName: 'MC_MoveAbsolute', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Position', 'Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'Direction'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_MoveAbsolute',
  },
  MC_MOVERELATIVE: {
    partName: 'MC_MoveRelative', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Distance', 'Velocity', 'Acceleration', 'Deceleration', 'Jerk'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_MoveRelative',
  },
  MC_MOVEVELOCITY: {
    partName: 'MC_MoveVelocity', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'Direction', 'Current', 'PositionControlled'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_MoveVelocity',
  },
  MC_MOVEJOG: {
    partName: 'MC_MoveJog', main: 'en', flowIn: ['JogForward', 'JogBackward'], valIn: ['Axis'], optIn: ['Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'PositionControlled'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_MoveJog',
  },
  MC_HALT: {
    partName: 'MC_Halt', main: 'en', flowIn: ['Execute'], valIn: ['Axis'], optIn: ['Deceleration', 'Jerk', 'AbortAcceleration'],
    valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], flowOut: 'eno', kind: 'motion', defType: 'Void', posParams: ['Axis'], instType: 'MC_Halt',
  },
};

// CPU-exact Motion Control XML profiles verified against live TIA Portal V20 Openness
const MOTION_PROFILES = {
  's7-1200': {
    version: '7.0',
    realType: 'Real',
    errorIdPin: 'ErrorID',
    boxes: {
      MC_POWER: { partName: 'MC_Power', optIn: ['StartMode', 'StopMode'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Status', 'Busy', 'Error'], types: { StartMode: 'Int', StopMode: 'Int' } },
      MC_RESET: { partName: 'MC_Reset', optIn: ['Restart'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'Error'], types: {} },
      MC_HOME: { partName: 'MC_Home', optIn: ['Position', 'Mode'], valOut: ['ErrorID', 'ErrorInfo', 'ReferenceMarkPosition'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: { Mode: 'Int' } },
      MC_MOVEABSOLUTE: { partName: 'MC_MoveAbsolute', optIn: ['Position', 'Velocity', 'Direction'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: { Direction: 'Int' } },
      MC_MOVERELATIVE: { partName: 'MC_MoveRelative', optIn: ['Distance', 'Velocity'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: {} },
      MC_MOVEVELOCITY: { partName: 'MC_MoveVelocity', optIn: ['Velocity', 'Direction', 'Current', 'PositionControlled'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], types: { Direction: 'Int' } },
      MC_MOVEJOG: { partName: 'MC_MoveJog', optIn: ['Velocity', 'PositionControlled'], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], types: {} },
      MC_HALT: { partName: 'MC_Halt', optIn: [], valOut: ['ErrorID', 'ErrorInfo'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: {} },
    },
  },
  's7-1500': {
    version: '8.0',
    realType: 'LReal',
    errorIdPin: 'ErrorId',
    boxes: {
      MC_POWER: { partName: 'MC_POWER', optIn: ['StartMode', 'StopMode'], valOut: ['ErrorId'], boolOut: ['Status', 'Busy', 'Error'], types: { StartMode: 'DInt', StopMode: 'Int' } },
      MC_RESET: { partName: 'MC_RESET', optIn: ['Restart'], valOut: ['ErrorId'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: {} },
      MC_HOME: { partName: 'MC_HOME', optIn: ['Position', 'Mode', 'Sensor'], valOut: ['ReferenceMarkPosition', 'ErrorId'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: { Mode: 'Int', Sensor: 'DInt' } },
      MC_MOVEABSOLUTE: { partName: 'MC_MOVEABSOLUTE', optIn: ['Position', 'Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'Direction'], valOut: ['ErrorId'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: { Direction: 'Int' } },
      MC_MOVERELATIVE: { partName: 'MC_MOVERELATIVE', optIn: ['Distance', 'Velocity', 'Acceleration', 'Deceleration', 'Jerk'], valOut: ['ErrorId'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: {} },
      MC_MOVEVELOCITY: { partName: 'MC_MOVEVELOCITY', optIn: ['Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'Direction', 'Current', 'PositionControlled'], valOut: ['ErrorId'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], types: { Direction: 'Int' } },
      MC_MOVEJOG: { partName: 'MC_MOVEJOG', optIn: ['Velocity', 'Acceleration', 'Deceleration', 'Jerk', 'PositionControlled'], valOut: ['ErrorId'], boolOut: ['InVelocity', 'Busy', 'CommandAborted', 'Error'], types: {} },
      MC_HALT: { partName: 'MC_HALT', optIn: ['Deceleration', 'Jerk', 'AbortAcceleration'], valOut: ['ErrorId'], boolOut: ['Done', 'Busy', 'CommandAborted', 'Error'], types: {} },
    },
  },
};

function motionBoxSpec(boxKey, motionProfile) {
  const key = motionProfile === 's7-1500' ? 's7-1500' : 's7-1200';
  const prof = MOTION_PROFILES[key];
  const base = BOXES[boxKey];
  const entry = prof.boxes[boxKey];
  if (!base || !entry) return null;
  return {
    profile: key,
    version: prof.version,
    realType: prof.realType,
    errorIdPin: prof.errorIdPin,
    partName: entry.partName,
    instType: entry.partName,
    main: base.main,
    flowIn: base.flowIn,
    valIn: base.valIn,
    optIn: entry.optIn,
    valOut: entry.valOut,
    boolOut: entry.boolOut,
    flowOut: base.flowOut,
    types: entry.types || {},
  };
}

const BOX_FROM_PART = {};
for (const [k, v] of Object.entries(BOXES)) {
  BOX_FROM_PART[v.partName || k] = k;
  if (v.kind === 'motion') BOX_FROM_PART[k] = k;
}

function boxInstanceType(name, type) {
  const b = BOXES[name];
  if (!b) return name;
  if (b.instType) return b.instType;
  if (b.kind === 'timer') return name + '_' + (type === 'LTime' ? 'LTIME' : 'TIME');
  return name + '_' + String(type || 'Int').toUpperCase();
}

const COND_FUNCS = new Set(['NO', 'NC', 'NOT', 'RTRIG', 'FTRIG', 'PCONTACT', 'NCONTACT', 'TRUE', ...Object.keys(REL), ...Object.keys(RANGE)]);
const ACTION_FUNCS = new Set([
  'COIL', 'NCOIL', 'SET', 'RESET', 'MOVE', 'CALL', 'SEL', ...Object.keys(LATCHES),
  ...Object.keys(MATH),
  ...Object.keys(BITWISE_ALIASES),
  ...Object.keys(SHIFT),
  ...Object.keys(UNARY_MATH),
  ...Object.keys(CONV_OPS),
  ...Object.keys(BOXES),
]);

// Pin direction knowledge for reading unknown/known parts
const MOTION_OUT_PINS = new Set(['Status', 'Done', 'Busy', 'Error', 'ErrorID', 'ErrorId', 'ErrorInfo', 'CommandAborted', 'InVelocity', 'ReferenceMarkPosition']);
const OUT_PIN = /^(out\d*|eno|Q|ET|QU|QD|CV|ret_val)$/i;
function isOutputPin(pin, partName) {
  if (OUT_PIN.test(pin)) return true;
  if (partName && BOX_FROM_PART[partName] && MOTION_OUT_PINS.has(pin)) return true;
  return false;
}

const PART_KIND = {
  Contact: 'cond', PBox: 'cond', NBox: 'cond', PContact: 'cond', NContact: 'cond', Not: 'cond', O: 'cond',
  InRange: 'cond', OutRange: 'cond', Sr: 'action', Rs: 'action', Sel: 'action', SEL: 'action',
  Eq: 'cond', Ne: 'cond', Gt: 'cond', Lt: 'cond', Ge: 'cond', Le: 'cond',
  Coil: 'action', SCoil: 'action', RCoil: 'action', Move: 'action',
  Add: 'action', Sub: 'action', Mul: 'action', Div: 'action', Mod: 'action', Min: 'action', Max: 'action', MIN: 'action', MAX: 'action',
  And: 'action', Or: 'action', Xor: 'action', Shl: 'action', Shr: 'action',
  TON: 'action', TOF: 'action', TP: 'action', TONR: 'action', CTU: 'action', CTD: 'action', CTUD: 'action',
};
for (const part of Object.values(UNARY_MATH)) PART_KIND[part] = 'action';
for (const part of Object.keys(CONV_FROM_PART)) PART_KIND[part] = 'action';
for (const [k, info] of Object.entries(BOXES)) {
  PART_KIND[info.partName || ''] = 'action';
  if (info.kind === 'motion') PART_KIND[k] = 'action';
}
delete PART_KIND[''];

const COND_FLOW_IN = { Contact: 'in', PBox: 'in', NBox: 'in', PContact: 'pre', NContact: 'pre', Not: 'in', Eq: 'pre', Ne: 'pre', Gt: 'pre', Lt: 'pre', Ge: 'pre', Le: 'pre', InRange: 'pre', OutRange: 'pre' };
const ACTION_FLOW_IN = {
  Coil: 'in', SCoil: 'in', RCoil: 'in', Move: 'en', Sel: 'en', SEL: 'en', Sr: LATCHES.SR.main, Rs: LATCHES.RS.main,
  Add: 'en', Sub: 'en', Mul: 'en', Div: 'en', Mod: 'en', Min: 'en', Max: 'en', MIN: 'en', MAX: 'en',
  And: 'en', Or: 'en', Xor: 'en', Shl: 'en', Shr: 'en',
};
for (const part of Object.values(UNARY_MATH)) ACTION_FLOW_IN[part] = 'en';
for (const part of Object.keys(CONV_FROM_PART)) ACTION_FLOW_IN[part] = 'en';

// Default XML templates (overridable by learned data)
// Note: In TIA Portal V20, Sub/Div/Mod/Limit/Convert/Round/Trunc/Ceil/Floor/Unary do NOT take a Card template (only Add, Mul, Min, Max, Move, O do).
const DEFAULT_TEMPLATES = {
  O: [['Card', 'Cardinality']],
  Eq: [['SrcType', 'Type']], Ne: [['SrcType', 'Type']], Gt: [['SrcType', 'Type']], Lt: [['SrcType', 'Type']], Ge: [['SrcType', 'Type']], Le: [['SrcType', 'Type']],
  Move: [['Card', 'Cardinality']],
  Add: [['Card', 'Cardinality'], ['SrcType', 'Type']],
  Sub: [['SrcType', 'Type']],
  Mul: [['Card', 'Cardinality'], ['SrcType', 'Type']],
  Div: [['SrcType', 'Type']],
  Mod: [['SrcType', 'Type']],
  Min: [['Card', 'Cardinality'], ['value_type', 'Type']],
  Max: [['Card', 'Cardinality'], ['value_type', 'Type']],
  And: [['Card', 'Cardinality'], ['SrcType', 'Type']],
  Or: [['Card', 'Cardinality'], ['SrcType', 'Type']],
  Xor: [['Card', 'Cardinality'], ['SrcType', 'Type']],
  Shl: [['SrcType', 'Type']],
  Shr: [['SrcType', 'Type']],
  Convert: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Trunc: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Round: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Ceil: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Floor: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Normalize: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Scale_X: [['SrcType', 'Type'], ['DestType', 'DestType']],
  Limit: [['value_type', 'Type']],
  InRange: [['SrcType', 'Type']], OutRange: [['SrcType', 'Type']], Sel: [['value_type', 'Type']],
  TON: [['time_type', 'Type']], TOF: [['time_type', 'Type']], TP: [['time_type', 'Type']], TONR: [['time_type', 'Type']],
  CTU: [['value_type', 'Type']], CTD: [['value_type', 'Type']], CTUD: [['value_type', 'Type']],
};
for (const part of Object.values(UNARY_MATH)) DEFAULT_TEMPLATES[part] = [['SrcType', 'Type']];

const DEFAULT_VERSION = {
  TON: '1.0', TOF: '1.0', TP: '1.0', TONR: '1.0', CTU: '1.0', CTD: '1.0', CTUD: '1.0',
  MC_Power: '7.0', MC_Reset: '7.0', MC_Home: '7.0', MC_MoveAbsolute: '7.0',
  MC_MoveRelative: '7.0', MC_MoveVelocity: '7.0', MC_MoveJog: '7.0', MC_Halt: '7.0',
  MC_POWER: '8.0', MC_RESET: '8.0', MC_HOME: '8.0', MC_MOVEABSOLUTE: '8.0',
  MC_MOVERELATIVE: '8.0', MC_MOVEVELOCITY: '8.0', MC_MOVEJOG: '8.0', MC_HALT: '8.0',
};

// Parts that never carry a Card template in TIA Portal V20 FlgNet.
// Emitting Card on fixed-arity boxes makes TIA Portal XML import fail.
const NO_CARD_PARTS = new Set([
  'Sub', 'Div', 'Mod', 'InRange', 'OutRange', 'Shl', 'Shr',
  ...Object.values(UNARY_MATH),
  ...Object.values(CONV_OPS).map(info => info.part),
]);
const DUAL_TYPE_PARTS = new Set(Object.values(CONV_OPS).filter(info => info.dualType).map(info => info.part));
const TIMER_PARTS = new Set(['TON', 'TOF', 'TP', 'TONR']);
const COUNTER_PARTS = new Set(['CTU', 'CTD', 'CTUD']);
const VALUE_TYPE_PARTS = new Set(['Sel', 'Min', 'Max', 'Limit']);

function templatesFor(partName, ctx, learned) {
  const L = learned && learned.parts && learned.parts[partName];
  let defs;
  if (L && L.templates && L.templates.length) {
    // Mirror what this TIA installation really writes, but never propagate a
    // Card template onto fixed-arity parts (a stale learned Card breaks XML import).
    defs = L.templates
      .filter(t => !(NO_CARD_PARTS.has(partName) && t.name === 'Card')
        && !(VALUE_TYPE_PARTS.has(partName) && (t.name === 'SrcType' || (partName === 'Sel' && t.name === 'Card'))))
      .map(t => [t.name, t.type, t.value]);
    if (NO_CARD_PARTS.has(partName) && !VALUE_TYPE_PARTS.has(partName) && !defs.some(d => d[0] === 'SrcType')) defs.push(['SrcType', 'Type']);
    if (VARIADIC_MATH.has(MATH_FROM_PART[partName])) {
      for (const template of DEFAULT_TEMPLATES[partName]) if (!defs.some(d => d[0] === template[0])) defs.push(template);
    }
    if (DUAL_TYPE_PARTS.has(partName) && !defs.some(d => d[0] === 'DestType')) defs.push(['DestType', 'DestType']);
    if (TIMER_PARTS.has(partName) && !defs.some(d => d[0] === 'time_type')) defs.push(['time_type', 'Type']);
    if ((COUNTER_PARTS.has(partName) || VALUE_TYPE_PARTS.has(partName)) && !defs.some(d => d[0] === 'value_type')) defs.push(['value_type', 'Type']);
  } else {
    defs = DEFAULT_TEMPLATES[partName] || [];
  }
  return defs.map(d => {
    const [name, type, value] = d;
    let v = value;
    if (name === 'DestType' || type === 'DestType') v = ctx.destType || ctx.type;
    else if (type === 'Type') v = ctx.type;
    else if (type === 'Cardinality') v = String(ctx.card !== undefined ? ctx.card : (value || '1'));
    return { name, type: type === 'DestType' ? 'Type' : type, value: v };
  });
}
function versionFor(partName, learned) {
  const L = learned && learned.parts && learned.parts[partName];
  if (L && L.version !== undefined) return L.version;
  return DEFAULT_VERSION[partName];
}

// This offline model owns EN and ENO. A user argument sharing one of
// those pins cannot be distinguished from the control path by netOf().
function callPins(params, label, report) {
  const pins = new Map([['en', 'Input'], ['eno', 'Output']]);
  for (const p of params) {
    if (!p.name) { report('missing CALL parameter name ' + label); continue; }
    const key = p.name.toLowerCase();
    if (key === 'inst' || pins.has(key)) report('ambiguous CALL parameter ' + label + '.' + p.name);
    else pins.set(key, p.section);
    if (!['Input', 'Output', 'InOut', 'Return'].includes(p.section)) {
      report('unsupported CALL section ' + label + '.' + p.name + ' (' + p.section + ')');
    }
  }
  return pins;
}

module.exports = {
  callPins,
  REL, REL_FROM_PART, REL_SYM,
  MATH, MATH_FROM_PART, MATH_SYM, BITWISE_ALIASES, VARIADIC_MATH, SHIFT, SHIFT_FROM_PART, mathInputs, dataType,
  RANGE, RANGE_FROM_PART, RANGE_PINS, LATCHES, LATCH_FROM_PART,
  UNARY_MATH, UNARY_FROM_PART,
  CONV_OPS, CONV_FROM_PART,
  COILS, BOXES, BOX_FROM_PART, MOTION_PROFILES, motionBoxSpec, MOTION_OUT_PINS, boxInstanceType,
  COND_FUNCS, ACTION_FUNCS, isOutputPin, PART_KIND, COND_FLOW_IN, ACTION_FLOW_IN, templatesFor, versionFor,
};
