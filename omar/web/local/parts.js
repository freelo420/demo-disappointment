var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined")
    return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});

// ../blood/browser/program.js
var [FIRST, SURE] = [1, 2];
var DAMAGED = "this demo is damaged";
var ROW_WIDTHS = [4, 8, 1, 1, 4, 4, 4, 4, 4, 4, 4, 2, 2, 1, 8, 8];
var [WEAPON, SEEN_BY, WEAPONS] = [12, 14, 15];
var FACTS_COLUMNS = 16;
var SPAN = ["part", "round", "from", "to", "seenFrom", "seenTo"];
var LISTS = 32;
var round = (bytes) => Math.ceil(bytes / 16) * 16;

class Program {
  static async start(module) {
    const { exports } = await WebAssembly.instantiate(module, {});
    exports.__wasm_call_ctors?.();
    return new Program(exports);
  }
  constructor(exports) {
    this.exports = exports;
    this.window = { at: 0, size: 0, used: 0 };
  }
  get memory() {
    return this.exports.memory.buffer;
  }
  bytes(at, length) {
    return new Uint8Array(this.memory, at, length);
  }
  alloc(size) {
    const at = this.exports.blood_alloc(round(size) || 16, 16) >>> 0;
    if (!at)
      throw new Error("there is not enough memory for this demo");
    return at;
  }
  free(at, size) {
    this.exports.blood_free(at, round(size) || 16);
  }
  among(sizes, act) {
    let end = 0;
    const offsets = sizes.map((size) => {
      const at2 = end;
      end += round(size);
      return at2;
    });
    const at = this.alloc(end);
    try {
      return act(offsets.map((offset) => at + offset), at, end);
    } finally {
      this.free(at, end);
    }
  }
  lend(bytes, act) {
    return this.among([bytes.length], ([at]) => {
      this.bytes(at, bytes.length).set(bytes);
      return act(at, bytes.length);
    });
  }
  words(room, act) {
    return this.among([room * 4], ([at]) => {
      const count = act(at, room);
      return new Uint32Array(this.memory, at, count).slice();
    });
  }
  hunt(head, tail, size) {
    return this.lend(head, (at, length) => this.lend(tail, (end, rest) => this.exports.omarcs_hunt(at, length, end, rest, size)));
  }
  wishes(hunts) {
    const words = this.words(3 * 1024, (at, room) => 3 * this.exports.omarcs_wishes(hunts, at, room));
    return Array.from({ length: words.length / 3 }, (_, i) => words.subarray(i * 3, i * 3 + 3));
  }
  look(hunts, hunt, piece, base) {
    return this.words(2, (at, room) => {
      this.lend(piece, (from, length) => this.exports.omarcs_look(hunts, hunt, from, length, base, at, room));
      return room;
    });
  }
  found(hunts) {
    const words = this.words(2 * 1024, (at, room) => 2 * this.exports.omarcs_found(hunts, at, room));
    return Array.from({ length: words.length / 2 }, (_, i) => words.subarray(i * 2, i * 2 + 2));
  }
  listed() {
    return this.exports.omarcs_listed();
  }
  list(listed, i, packet) {
    return this.lend(packet, (at, length) => this.exports.omarcs_list(listed, i, at, length));
  }
  tables(listed) {
    return this.written(this.exports.omarcs_tables(listed));
  }
  walk() {
    return this.exports.omarcs_walk();
  }
  walkOn(walk, piece, base, last) {
    return this.lend(piece, (at, length) => this.exports.omarcs_walk_on(walk, at, length, base, last)) >>> 0;
  }
  walked(walk) {
    const count = this.among([4], ([end]) => this.exports.omarcs_walked(walk, 0, 0, end, 1));
    return this.among([count * 12, 4], ([places, end]) => {
      this.exports.omarcs_walked(walk, places, count, end, 1);
      const words = new Uint32Array(this.memory, places, count * 3).slice();
      return {
        frames: Array.from({ length: count }, (_, i) => words.subarray(i * 3, i * 3 + 3)),
        end: new Uint32Array(this.memory, end, 1)[0]
      };
    });
  }
  preface(head) {
    return this.lend(head, (at, length) => this.exports.omarcs_preface(at, length)) >>> 0;
  }
  learn(small) {
    if (this.learned)
      this.exports.omarcs_unlearn(this.learned);
    this.learned = this.lend(small, (at, length) => this.exports.omarcs_learn(at, length));
    if (!this.learned)
      throw new Error(DAMAGED);
  }
  learnTables(tables) {
    if (!this.learned || !this.lend(tables, (at, length) => this.exports.omarcs_learn_tables(this.learned, at, length)))
      throw new Error(DAMAGED);
  }
  begin({ to, last, first, sure }) {
    if (!this.learned)
      throw new Error(DAMAGED);
    this.window.used = 0;
    const room = this.spare ?? 0n;
    this.spare = null;
    return this.exports.omarcs_begin(this.learned, room, to, last, (first ? FIRST : 0) | (sure ? SURE : 0));
  }
  goOn(begun, bytes) {
    const length = this.window.used + bytes.length;
    if (length > this.window.size)
      this.widen(2 * length);
    const { at, used } = this.window;
    this.bytes(at + used, bytes.length).set(bytes);
    const read = this.exports.omarcs_go_on(this.learned, begun, at, length) >>> 0;
    this.bytes(at, length).copyWithin(0, read);
    this.window.used = length - read;
  }
  widen(size) {
    const { at, size: had, used } = this.window;
    this.window = { at: this.alloc(size), size, used };
    if (!had)
      return;
    this.bytes(this.window.at, used).set(this.bytes(at, used));
    this.free(at, had);
  }
  giveUp(begun) {
    this.exports.omarcs_give_up(begun);
  }
  end(begun) {
    const [lists, rows] = this.among([8], ([at]) => {
      const lists2 = this.exports.omarcs_end(begun, at, 1);
      return [lists2, lists2 && new BigUint64Array(this.memory, at, 1)[0]];
    });
    return lists ? { lists, rows: this.rows(rows) } : null;
  }
  rows(rows) {
    const told = this.words(ROW_WIDTHS.length + 3, (at2, room) => {
      this.exports.omarcs_rows(rows, at2, room);
      return room;
    });
    const [count, seen, weapons] = told.subarray(ROW_WIDTHS.length);
    const lengths = ROW_WIDTHS.map((width, i) => width * (i === SEEN_BY ? seen : i === WEAPONS ? weapons : count));
    const all = new Uint8Array(lengths.reduce((sum, length) => sum + round(length), 0));
    let at = 0;
    const columns = lengths.map((length, i) => {
      const column = all.subarray(at, at + length);
      column.set(this.bytes(told[i], length));
      at += round(length);
      return column;
    });
    this.spare = rows;
    return columns;
  }
  dropPart(lists) {
    this.exports.omarcs_drop_part(lists);
  }
  give(lists) {
    return this.among([LISTS * 4, LISTS * 4, 16], ([counts, sizes, numbers]) => {
      this.exports.omarcs_shape(lists, counts, LISTS, sizes, LISTS, numbers, 4);
      const shape = [counts, sizes, numbers].map((at, i) => new Uint32Array(this.memory, at, i < 2 ? LISTS : 4).slice());
      const lengths = [...shape[0]].map((count, i) => count * shape[1][i]);
      return this.among(lengths, (places, at, size) => {
        this.bytes(at, size).fill(0);
        this.exports.omarcs_give(lists, ...places.flatMap((place, i) => [place, shape[0][i]]));
        return { shape, bytes: this.memory.slice(at, at + size) };
      });
    });
  }
  take({ shape: [counts, sizes, numbers], bytes }) {
    return this.among([numbers.byteLength, bytes.byteLength], ([told, at]) => {
      new Uint32Array(this.memory, told, numbers.length).set(numbers);
      this.bytes(at, bytes.byteLength).set(new Uint8Array(bytes));
      let place = at;
      const places = [...counts].flatMap((count, i) => {
        const here = place;
        place += round(count * sizes[i]);
        return [here, count];
      });
      return this.exports.omarcs_take(told, numbers.length, ...places);
    });
  }
  join(lists) {
    return this.among([lists.length * 8], ([at]) => {
      new BigUint64Array(this.memory, at, lists.length).set(lists);
      return this.exports.omarcs_join(this.learned, at, lists.length);
    });
  }
  spans(joined) {
    const count = this.exports.omarcs_spans(joined, 0, 0);
    const words = this.words(count * SPAN.length, (at) => SPAN.length * this.exports.omarcs_spans(joined, at, count));
    return Array.from({ length: count }, (_, i) => Object.fromEntries(SPAN.map((name, j) => [name, words[i * SPAN.length + j]])));
  }
  numberWeapons(joined, columns, spans) {
    const [held, weapons] = [columns[WEAPON], columns[WEAPONS]];
    this.among([weapons.length, held.length, spans.length * SPAN.length * 4], ([names, at, places]) => {
      this.bytes(names, weapons.length).set(weapons);
      this.bytes(at, held.length).set(held);
      new Uint32Array(this.memory, places, spans.length * SPAN.length).set(spans.flatMap((span) => SPAN.map((name) => span[name])));
      this.exports.omarcs_weapons(joined, names, weapons.length / 8, at, held.length / 2, places, spans.length);
      held.set(this.bytes(at, held.length));
    });
  }
  static cut(parts, spans) {
    return ROW_WIDTHS.slice(0, WEAPONS).map((width, i) => spans.map(({ part, from, to, seenFrom, seenTo }) => i === SEEN_BY ? parts[part][i].subarray(seenFrom * width, seenTo * width) : parts[part][i].subarray(from * width, to * width)));
  }
  complete(joined) {
    this.exports.omarcs_complete(this.learned, joined);
    return [0, 1].map((behind) => this.written(this.exports.omarcs_columns(joined, behind)));
  }
  heads(joined, rows, seen) {
    return this.among([FACTS_COLUMNS * 4], ([at]) => {
      const heads = this.exports.omarcs_heads(joined, rows, seen, at, FACTS_COLUMNS);
      const ends = new Uint32Array(this.memory, at, FACTS_COLUMNS).slice();
      const bytes = this.written(heads);
      return [...ends].map((end, i) => bytes.subarray(i ? ends[i - 1] : 0, end));
    });
  }
  makeUp() {
    const demo = this.exports.omarcs_make_up();
    if (!demo)
      throw new Error("there is no demo to warm up with");
    return this.written(demo);
  }
  written(bytes) {
    const [at, size] = this.words(2, (room, count) => {
      this.exports.omarcs_bytes(bytes, room, count);
      return count;
    });
    const all = this.bytes(at, size).slice();
    this.exports.omarcs_drop_bytes(bytes);
    return all;
  }
}

// ../blood/browser/work.js
var PIECE = 1 << 18;

class Work {
  static async start(module) {
    return new Work(await Program.start(module));
  }
  constructor(program) {
    this.program = program;
  }
  async pieces(demo, from, to, act) {
    if (Array.isArray(demo)) {
      for (const bytes of demo)
        for (let at = 0;at < bytes.length; at += PIECE)
          act(bytes.subarray(at, at + PIECE));
      return;
    }
    const part = demo.slice(from, to);
    const stream = part.stream();
    this.reading = { part, stream };
    let had = 0;
    let [reader, buffer] = [null, null];
    try {
      reader = stream.getReader({ mode: "byob" });
      buffer = new ArrayBuffer(PIECE);
    } catch {
      reader = stream.getReader();
    }
    for (;; ) {
      const { value, done } = await (buffer ? reader.read(new Uint8Array(buffer)) : reader.read());
      if (done)
        break;
      act(value);
      had += value.length;
      if (buffer)
        buffer = value.buffer;
    }
    this.reading = null;
    if (had < to - from)
      throw new Error("the file ended early");
  }
  makeUp() {
    return this.program.makeUp();
  }
  learn(small) {
    this.program.learn(small);
  }
  learnTables(tables) {
    this.program.learnTables(tables);
  }
  async read(demo, { index, from, to, behind, last, sure }) {
    const { program } = this;
    const begun = program.begin({ to: to - from, last: last - from, first: !index, sure });
    try {
      await this.pieces(demo, from, behind, (bytes) => program.goOn(begun, bytes));
    } catch (problem) {
      program.giveUp(begun);
      throw problem;
    }
    return program.end(begun);
  }
}

// ../blood/browser/worker.js
var work = null;
var acts = {
  start: async (module) => void (work = await Work.start(module)),
  learn: (small) => work.learn(small),
  learnTables: (tables) => work.learnTables(tables),
  read: async (demo, part) => {
    const read = await work.read(demo, part);
    return read && { ...read, lists: work.program.give(read.lists) };
  },
  makeUp: () => work.makeUp(),
  memory: () => work.program.memory.byteLength
};
var buffers = (answer) => {
  if (answer instanceof Uint8Array)
    return [answer.buffer];
  return answer?.rows ? [answer.lists.bytes, answer.rows[0].buffer] : [];
};
var line = Promise.resolve();
addEventListener("message", ({ data: { id, act, given } }) => {
  line = line.then(async () => {
    try {
      const answer = await acts[act](...given);
      postMessage({ id, answer }, buffers(answer));
    } catch (problem) {
      postMessage({ id, problem: problem instanceof WebAssembly.RuntimeError ? DAMAGED : problem.message });
    }
  });
});
