/**
 * Logic: work out who sat at which desk from what they left behind, then name
 * the one person the clues point to.
 */
export class SeatingPuzzle {
  constructor({ seats, people, answer, holder }) {
    this.seats = seats; // ids
    this.people = people; // names
    this.answer = answer; // seat -> name
    this.holder = holder;
    this.at = {}; // seat -> name
  }

  seatOf(name) {
    return this.seats.find((s) => this.at[s] === name) ?? null;
  }

  /** Seat someone. Whoever was there goes to the newcomer's old place. */
  sit(name, seat) {
    const from = this.seatOf(name);
    const other = this.at[seat];
    if (from) delete this.at[from];
    if (other && other !== name && from) this.at[from] = other;
    this.at[seat] = name;
  }

  get full() {
    return this.seats.every((s) => this.at[s]);
  }

  get right() {
    return this.seats.filter((s) => this.at[s] === this.answer[s]).length;
  }

  get seated() {
    return this.right === this.seats.length;
  }

  name(person) {
    return this.seated && person === this.holder;
  }

  fixNext() {
    const seat = this.seats.find((s) => this.at[s] !== this.answer[s]);
    if (seat) this.sit(this.answer[seat], seat);
    return seat ?? null;
  }
}
