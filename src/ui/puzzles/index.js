import { ArgueView } from './argue.js';
import { CircuitView } from './circuit.js';
import { DeductionView } from './deduction.js';
import { HoldView } from './hold.js';
import { MendView } from './mend.js';
import { PatternView } from './pattern.js';
import { PredictView } from './predict.js';
import { RingsView } from './rings.js';
import { SeatingView } from './seating.js';
import { SequenceView } from './sequence.js';
import { StampView } from './stamp.js';
import { TuningView } from './tuning.js';
import { WaveView } from './wave.js';

/**
 * Puzzle screens by the `puzzle` name used in level data. Each view has
 * how(touch), build(board), key(e), assist() (do one right step, return what was done), and optionally update(dt) and destroy().
 * It talks back through the host: status, sound, fail, solve, and has(flag) for what the player has found.
 */
export const PUZZLES = {
  circuit: CircuitView, deduction: DeductionView, pattern: PatternView, sequence: SequenceView, tuning: TuningView,
  predict: PredictView, wave: WaveView,
  mend: MendView, stamp: StampView, seating: SeatingView,
  rings: RingsView, argue: ArgueView, hold: HoldView,
};
