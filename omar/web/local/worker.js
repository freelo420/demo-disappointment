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

// ../blood/browser/demo.js
var [SEND_TABLES, CLASS_INFO, FILE_HEADER, SIGNON, FULL_PACKET] = [4, 5, 1, 8, 13];
var MAGIC = "PBDEMS2\x00";
var HEAD = 1 << 18;
var TAIL = 1 << 12;
var PIECE2 = 1 << 23;
var BEHIND = 80;
var STOP = new Uint8Array(3);
async function bytesOf(file, from, to) {
  const end = Math.min(to, file.size);
  return file instanceof Held ? together(file.between(from, end)) : new Uint8Array(await file.slice(from, end).arrayBuffer());
}
function together(pieces) {
  const all = new Uint8Array(pieces.reduce((size, piece) => size + piece.length, 0));
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length;
  }
  return all;
}

class Held {
  constructor(pieces) {
    this.pieces = pieces;
    this.size = pieces.reduce((size, { length }) => size + length, 0);
  }
  between(from, to) {
    let end = 0;
    return this.pieces.flatMap((piece) => {
      const start = end;
      end += piece.length;
      return start < to && end > from ? [piece.subarray(Math.max(0, from - start), to - start)] : [];
    });
  }
}

class Helper {
  constructor(script) {
    this.worker = new Worker(script, { type: "module" });
    this.asked = new Map;
    this.worker.onmessage = ({ data: { id, answer, problem } }) => {
      const { resolve, reject } = this.asked.get(id);
      this.asked.delete(id);
      if (problem)
        reject(new Error(problem));
      else
        resolve(answer);
    };
    this.worker.onerror = ({ message }) => {
      for (const { reject } of this.asked.values())
        reject(new Error(message || "a worker stopped"));
      this.asked.clear();
    };
  }
  ask(act, ...given) {
    return this.send(act, given, []);
  }
  send(act, given, moved) {
    return new Promise((resolve, reject) => {
      const id = this.last = (this.last ?? 0) + 1;
      this.asked.set(id, { resolve, reject });
      this.worker.postMessage({ id, act, given }, moved);
    });
  }
  read(demo, part) {
    if (!(demo instanceof Held))
      return this.ask("read", demo, part);
    const bytes = demo.between(part.from, part.behind).map((piece) => piece.slice());
    return this.send("read", [bytes, part], bytes.map(({ buffer }) => buffer));
  }
}

class Alone {
  constructor(program) {
    this.work = new Work(program);
  }
  async ask(act, ...given) {
    return this.work[act](...given);
  }
  read(demo, part) {
    return this.ask("read", demo instanceof Held ? demo.between(part.from, part.behind) : demo, part);
  }
}

class DemoReader {
  static async start(source, { workers = Math.min(navigator.hardwareConcurrency ?? 4, 8), script = new URL("./worker.js", import.meta.url), warm = true } = {}) {
    const response = await source;
    const module = response instanceof WebAssembly.Module ? response : await WebAssembly.compileStreaming(response);
    const helpers = Array.from({ length: workers }, () => new Helper(script));
    const [lead] = await Promise.all([Program.start(module), ...helpers.map((helper) => helper.ask("start", module))]);
    const reader = new DemoReader(module, lead, helpers);
    if (warm)
      reader.warm();
    return reader;
  }
  constructor(module, lead, helpers) {
    this.module = module;
    this.lead = lead;
    this.alone = !helpers.length;
    this.helpers = this.alone ? [new Alone(lead)] : helpers;
  }
  warm() {
    this.warmed = this.helpers[0].ask("makeUp").then((demo) => this.line || this.read(new Blob([demo]))).catch(() => {});
  }
  async memory() {
    const theirs = this.alone ? [] : await Promise.all(this.helpers.map((helper) => helper.ask("memory")));
    return theirs.reduce((sum, size) => sum + size, this.lead.memory.byteLength);
  }
  stop() {
    for (const { worker } of this.helpers)
      worker?.terminate();
  }
  read(demo) {
    const file = Array.isArray(demo) ? new Held(demo) : demo;
    const result = (this.line ?? Promise.resolve()).then(() => this.facts(file)).catch(async (problem) => {
      await this.renew();
      throw problem instanceof WebAssembly.RuntimeError ? new Error(DAMAGED, { cause: problem }) : problem;
    });
    this.line = result.catch(() => {});
    return result;
  }
  async renew() {
    this.lead = await Program.start(this.module);
    if (this.alone)
      this.helpers = [new Alone(this.lead)];
    else
      await Promise.all(this.helpers.map((helper) => helper.ask("start", this.module)));
  }
  async facts(file) {
    if (file.size >= 2 ** 32)
      throw new Error("this demo is too large");
    const [head, tail] = await Promise.all([bytesOf(file, 0, HEAD), bytesOf(file, Math.max(0, file.size - TAIL), file.size)]);
    if (![...MAGIC].every((letter, i) => head[i] === letter.charCodeAt(0)))
      throw new Error("this is not a CS2 demo");
    const parts = await this.looked(file, head, tail) ?? await this.walked(file);
    if (!parts)
      throw new Error(DAMAGED);
    const { lead } = this;
    const joined = lead.join(parts.map(({ lists }) => lists));
    const [before, behind] = lead.complete(joined);
    const spans = lead.spans(joined);
    parts.forEach(({ rows: rows2 }, i) => lead.numberWeapons(joined, rows2, spans.filter(({ part }) => part === i)));
    const rows = spans.reduce((sum, { from, to }) => sum + to - from, 0);
    const seen = spans.reduce((sum, { seenFrom, seenTo }) => sum + seenTo - seenFrom, 0);
    const rounds = new Uint16Array(rows);
    let row = 0;
    for (const { round: round2, from, to } of spans)
      rounds.fill(round2, row, row += to - from);
    const columns = Program.cut(parts.map(({ rows: rows2 }) => rows2), spans);
    columns.splice(1, 0, [new Uint8Array(rounds.buffer)]);
    const pieces = [before, ...lead.heads(joined, rows, seen).flatMap((head2, i) => [head2, ...columns[i]]), behind];
    return { pieces: pieces.filter(({ length }) => length), parts: parts.length };
  }
  all(act, ...given) {
    const answers = Promise.all(this.helpers.map((helper) => helper.ask(act, ...given)));
    answers.catch(() => {});
    return answers;
  }
  async looked(file, head, tail) {
    const { lead } = this;
    const preface = lead.preface(head);
    if (!preface)
      return null;
    const small = together([head.subarray(0, preface), STOP]);
    const learned = this.all("learn", small);
    const full = await this.hunt(file, head, tail);
    if (!full)
      return null;
    const tables = this.all("learnTables", full.tables);
    const parts = this.parts(file, small, full.starts, file.size, false);
    await Promise.all([learned, tables, parts]);
    return parts;
  }
  async hunt(file, head, tail) {
    const { lead } = this;
    const hunts = lead.hunt(head, tail, file.size);
    const listed = lead.listed();
    const cut = [];
    let sound = true;
    const list = (hunt, packet) => void (sound = lead.list(listed, hunt, packet) && sound);
    for (let wishes;(wishes = lead.wishes(hunts)).length; ) {
      await Promise.all(wishes.map(async ([hunt, from, to]) => {
        const piece = await bytesOf(file, from, to);
        const [start, end] = lead.look(hunts, hunt, piece, from);
        if (!end)
          return;
        const had = piece.subarray(start - from, end - from);
        if (end > to)
          cut.push(bytesOf(file, to, end).then((rest) => list(hunt, together([had, rest]))));
        else
          list(hunt, had);
      }));
    }
    await Promise.all(cut);
    const tables = lead.tables(listed);
    const full = lead.found(hunts);
    if (!sound || !full.length || full.some(([, to]) => to >= file.size))
      return null;
    return { starts: full.map(([from]) => from), tables };
  }
  async walked(file) {
    const { lead } = this;
    const walk = lead.walk();
    for (let from = 16;from; )
      from = lead.walkOn(walk, await bytesOf(file, from, from + PIECE2), from, file.size);
    const { frames, end } = lead.walked(walk);
    const whole = frames.filter(([, , to]) => to < file.size);
    const known = whole.filter(([kind]) => [SEND_TABLES, CLASS_INFO, FILE_HEADER, SIGNON, FULL_PACKET].includes(kind));
    const pieces = await Promise.all([[0, 16], ...known.map(([, from, to]) => [from, to])].map(([from, to]) => bytesOf(file, from, to)));
    const small = together([...pieces, STOP]);
    const learned = this.all("learn", small);
    const starts = whole.filter(([kind]) => kind === FULL_PACKET).map(([, from]) => from);
    const parts = this.parts(file, small, starts, end, true);
    await Promise.all([learned, parts]);
    return parts;
  }
  async parts(file, small, full, end, sure) {
    const { lead } = this;
    const parts = [0, ...full].map((from, index) => {
      const to = full[index] ?? end;
      return { index, from, to, behind: Math.min(to + BEHIND, file.size), last: file.size, sure };
    });
    const waiting = [...parts].sort((a, b) => b.to - b.from - (a.to - a.from));
    const read = [];
    const giveUp = (problem) => {
      waiting.length = 0;
      throw problem;
    };
    await Promise.all([
      ...this.helpers.map(async (helper) => {
        for (let part;part = waiting.shift(); ) {
          const found = await helper.read(file, part).catch(giveUp);
          if (found)
            read[part.index] = this.alone ? found : { ...found, lists: lead.take(found.lists) };
          else
            waiting.length = 0;
        }
      }),
      (async () => this.alone || lead.learn(small))()
    ]);
    if (parts.every((_, i) => read[i]))
      return read;
    for (const part of read)
      if (part)
        lead.dropPart(part.lists);
    return null;
  }
}

// src/cs2/music/fft.js
function spectrum(size) {
  const window = Float64Array.from({ length: size }, (_, at) => 0.5 - 0.5 * Math.cos(2 * Math.PI * at / size));
  const [real, imaginary, out] = [new Float64Array(size), new Float64Array(size), new Float32Array(size / 2)];
  const [cosine, sine] = [Math.cos, Math.sin].map((wave) => Float64Array.from({ length: size / 2 }, (_, at) => wave(-2 * Math.PI * at / size)));
  const order = Uint32Array.from({ length: size }, (_, at) => {
    let turned = 0;
    for (let bit = 1, left = at;bit < size; bit <<= 1, left >>= 1)
      turned = turned << 1 | left & 1;
    return turned;
  });
  return (samples, from) => {
    for (let at = 0;at < size; at++)
      real[order[at]] = window[at] * (samples[from + at] ?? 0);
    imaginary.fill(0);
    for (let half = 1;half < size; half *= 2) {
      const step = size / (2 * half);
      for (let start = 0;start < size; start += 2 * half) {
        for (let at = 0;at < half; at++) {
          const low = start + at, high = low + half, c = cosine[at * step], s = sine[at * step];
          const r = real[high] * c - imaginary[high] * s, i = real[high] * s + imaginary[high] * c;
          real[high] = real[low] - r;
          imaginary[high] = imaginary[low] - i;
          real[low] += r;
          imaginary[low] += i;
        }
      }
    }
    for (let at = 0;at < out.length; at++)
      out[at] = Math.sqrt(real[at] ** 2 + imaginary[at] ** 2) / size;
    return out;
  };
}

// src/cs2/music/loudness.js
function weigh(samples, rate) {
  const shelf = highShelf(1681.97, 3.99984, 0.70718, rate), pass = highPass(38.1355, 0.50033, rate);
  return filter(filter(samples, shelf), pass);
}
function highShelf(frequency, gain, q, rate) {
  const k = Math.tan(Math.PI * frequency / rate), high = 10 ** (gain / 20), band = high ** 0.49966, a0 = 1 + k / q + k * k;
  return [(high + band * k / q + k * k) / a0, 2 * (k * k - high) / a0, (high - band * k / q + k * k) / a0, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
}
function highPass(frequency, q, rate) {
  const k = Math.tan(Math.PI * frequency / rate), a0 = 1 + k / q + k * k;
  return [1, -2, 1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0];
}
function filter(samples, [b0, b1, b2, a1, a2]) {
  const out = new Float32Array(samples.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let at = 0;at < samples.length; at++) {
    const x = samples[at], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    out[at] = y1 = y;
  }
  return out;
}
function loudnessOver(channels, rate, seconds = 0.4, step = 0.1) {
  const hop = Math.round(step * rate), length = channels[0].length, count = Math.max(1, Math.ceil(length / hop)), power = new Float64Array(count);
  for (const channel of channels) {
    const heard = weigh(channel, rate);
    for (let at = 0;at < length; at++)
      power[Math.floor(at / hop)] += heard[at] ** 2;
  }
  const span = Math.round(seconds / step);
  return Array.from({ length: Math.max(1, count - span + 1) }, (_, first) => {
    let sum = 0;
    for (let index = first;index < Math.min(count, first + span); index++)
      sum += power[index];
    return level(sum / (span * hop));
  });
}
var level = (power) => -0.691 + 10 * Math.log10(power + 0.000000000001);
var mean = (levels) => level(levels.reduce((sum, value) => sum + 10 ** ((value + 0.691) / 10), 0) / levels.length);
function loudness(channels, rate) {
  const loud = loudnessOver(channels, rate).filter((value) => value > -70);
  if (!loud.length)
    return -Infinity;
  const floor = mean(loud) - 10;
  return mean(loud.filter((value) => value > floor));
}

// src/cs2/music/analyse.js
var RATE = 22050;
var SIZE = 1024;
var HOP = 128;
var LATE = 0.004;
var BANDS = 28;
var LOWEST = 40;
var HIGHEST = 9000;
var BASS = 6;
var SLOWEST = 70;
var FASTEST = 190;
var USUAL = 128;
var SPREAD = 0.7;
var TIGHT = 300;
var STEADY = 0.025;
var MOSTLY = 0.75;
var BAR = 4;
var JUMP = 3;
var OVER = 8;
var CLEARLY = 1.5;
function analyse(samples, sampleRate) {
  const { all, bass, tone, fps, late } = novelty(...slower(samples, sampleRate));
  const time = (frame) => Math.max(0, frame / fps + late);
  const bpm = tempo(all, fps), followed = follow(all, 60 * fps / bpm);
  const grid = steady(followed, all, fps), frames = grid?.frames ?? followed;
  const beats = frames.map(time), jump = beats.length > 2 * OVER ? jumps(samples, sampleRate, beats) : beats.map(() => null);
  const first = barStart(frames, bass, tone, jump), downbeats = beats.filter((_, index) => index % BAR === first);
  const energy = loudnessOver([samples], sampleRate, 1, 1), drops = findDrops(beats, jump, first);
  return { bpm: Math.round((grid?.bpm ?? pace(followed, fps)) * 100) / 100, steady: Boolean(grid), beats, downbeats, onsets: peaks(all, fps).map(({ frame, strength }) => ({ at: time(frame), strength })), energy, drops: drops.map(({ at }) => at), best: drops.toSorted((a, b) => b.jump - a.jump)[0]?.at ?? null };
}
function slower(samples, rate) {
  const each = Math.max(1, Math.round(rate / RATE)), out = new Float32Array(Math.floor(samples.length / each));
  for (let at = 0;at < out.length; at++) {
    let sum = 0;
    for (let index = 0;index < each; index++)
      sum += samples[at * each + index];
    out[at] = sum / each;
  }
  return [out, rate / each];
}
function novelty(samples, rate) {
  const measure = spectrum(SIZE), count = Math.max(1, Math.floor(samples.length / HOP));
  const edge = (band) => Math.round(LOWEST * (HIGHEST / LOWEST) ** (band / BANDS) * SIZE / rate);
  const bands = Array.from({ length: BANDS }, (_, band) => [edge(band), Math.max(edge(band) + 1, edge(band + 1))]);
  const [all, bass, tone] = [0, 1, 2].map(() => new Float32Array(count)), levels = Array.from({ length: count }, () => new Float32Array(BANDS));
  for (let frame = 0;frame < count; frame++) {
    const found = measure(samples, frame * HOP - SIZE / 2);
    bands.forEach(([from, to], band) => {
      let sum = 0;
      for (let bin = from;bin < to; bin++)
        sum += found[bin];
      levels[frame][band] = Math.log1p(1000 * sum);
      const more = levels[frame][band] - Math.max(levels[Math.max(0, frame - 3)][band], levels[Math.max(0, frame - 4)][band]);
      if (more > 0)
        all[frame] += more;
      if (more > 0 && band < BASS)
        bass[frame] += more;
    });
  }
  const fps = rate / HOP, half = Math.round(fps * 0.4);
  for (let frame = 4 * Math.ceil(half / 4);frame < count - half; frame += 4) {
    for (let band = 0;band < BANDS; band++) {
      let change = 0;
      for (let back = 1;back <= half; back += 8)
        change += levels[frame + back][band] - levels[frame - back][band];
      tone[frame] += Math.abs(change) / (half / 8);
    }
    for (let next = 1;next < 4; next++)
      tone[frame + next] = tone[frame];
  }
  return { all: standing(all, fps), bass: standing(bass, fps), tone, fps, late: LATE };
}
function standing(values, fps) {
  const reach = Math.round(fps / 2), sums = new Float64Array(values.length + 1);
  values.forEach((value, index) => sums[index + 1] = sums[index] + value);
  const out = values.map((value, index) => {
    const [from, to] = [Math.max(0, index - reach), Math.min(values.length, index + reach)];
    return Math.max(0, value - (sums[to] - sums[from]) / (to - from));
  });
  const size = Math.sqrt(out.reduce((sum, value) => sum + value * value, 0) / out.length) || 1;
  return out.map((value) => value / size);
}
var REPEATS = [[0.5, 0.7], [1, 1], [2, 0.7], [4, 0.7]];
var LOOSE = 0.004;
function tempo(novel, fps) {
  const longest = Math.ceil(60 * fps * 4 * (1 + LOOSE) / SLOWEST) + 3, like = new Float64Array(longest);
  for (let lag = 1;lag < longest; lag++) {
    let sum = 0;
    for (let frame = lag;frame < novel.length; frame++)
      sum += novel[frame] * novel[frame - lag];
    like[lag] = sum / Math.max(1, novel.length - lag);
  }
  const around = (lag) => {
    const reach = Math.max(1, Math.round(lag * LOOSE)) - 1;
    let most = 0;
    for (let at = Math.floor(lag) - reach;at <= Math.ceil(lag) + reach; at++)
      most = Math.max(most, like[at] ?? 0);
    return most;
  };
  let best = { score: -1, bpm: USUAL };
  for (let bpm = SLOWEST;bpm < FASTEST; bpm *= 1.002) {
    const beat = 60 * fps / bpm, prior = Math.exp(-0.5 * (Math.log2(bpm / USUAL) / SPREAD) ** 2);
    const score = prior * REPEATS.reduce((sum, [beats, weight]) => sum + weight * around(beats * beat), 0);
    if (score > best.score)
      best = { score, bpm };
  }
  return best.bpm;
}
function follow(novel, beat) {
  const count = novel.length, score = new Float64Array(count), before = new Int32Array(count).fill(-1), [near, far] = [Math.round(beat / 2), Math.round(beat * 2)];
  const cost = Float64Array.from({ length: far + 1 }, (_, gap) => gap ? -TIGHT * Math.log(gap / beat) ** 2 : -Infinity);
  for (let frame = 0;frame < count; frame++) {
    let best = 0;
    for (let gap = near;gap <= far && gap <= frame; gap++) {
      const total = score[frame - gap] + cost[gap];
      if (total > best)
        [best, before[frame]] = [total, frame - gap];
    }
    score[frame] = novel[frame] + best;
  }
  let at = count - 1;
  for (let frame = Math.max(0, count - far);frame < count; frame++)
    if (score[frame] > score[at])
      at = frame;
  const beats = [];
  for (;at >= 0; at = before[at])
    beats.push(at);
  return beats.reverse();
}
var middle = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
function pace(beats, fps) {
  const gaps = beats.slice(1).map((beat, index) => beat - beats[index]), usual = middle(gaps), even = gaps.filter((gap) => Math.abs(gap / usual - 1) < 0.1);
  return even.length ? 60 * fps * even.length / even.reduce((sum, gap) => sum + gap, 0) : USUAL;
}
function steady(beats, novel, fps) {
  if (beats.length < 16)
    return null;
  const guess = middle(beats.slice(1).map((beat, index) => beat - beats[index]));
  const [from, to] = [beats[0], novel.length - 1], land = (frame) => {
    const low = Math.floor(frame), part = frame - low;
    return (novel[low] ?? 0) * (1 - part) + (novel[low + 1] ?? 0) * part;
  };
  let best = { score: -1 };
  const search = (gaps, starts) => {
    for (const gap2 of gaps)
      for (const start2 of starts(gap2)) {
        let score = 0;
        for (let frame = start2;frame <= to; frame += gap2)
          score += land(frame);
        if (score * gap2 > best.score)
          best = { score: score * gap2, gap: gap2, start: start2 };
      }
  };
  const range = (low, high, step) => Array.from({ length: Math.max(1, Math.ceil((high - low) / step)) }, (_, index) => low + index * step);
  const fine = 1 / (beats.length * 1.5);
  search(range(guess - 1.5, guess + 1.5, fine), (gap2) => range(from % gap2, from % gap2 + gap2, 2));
  search(range(best.gap - fine, best.gap + fine, fine / 5), () => range(best.start - 2, best.start + 2, 0.25));
  const { gap, start } = best, off = beats.map((beat) => Math.abs(((beat - start + gap / 2) % gap + gap) % gap - gap / 2));
  const frames = range(start - Math.floor(start / gap) * gap, to, gap);
  const on = off.filter((value) => value < STEADY * fps).length / off.length;
  if (on < MOSTLY)
    return null;
  return { frames, bpm: 60 * fps / gap };
}
function barStart(beats, bass, tone, jump) {
  const score = new Float64Array(BAR), size = (values) => values.reduce((sum, value) => sum + value, 0) / values.length || 1, [one, two] = [size(bass), size(tone)];
  beats.forEach((beat, index) => {
    const frame = Math.round(beat);
    let hit = 0;
    for (let next = frame - 3;next <= frame + 3; next++)
      hit = Math.max(hit, bass[next] ?? 0);
    score[index % BAR] += 0.15 * hit / one + (tone[frame] ?? 0) / two;
  });
  const biggest = Array.from({ length: BAR }, (_, start) => Math.max(0, ...jump.filter((_2, index) => index % BAR === start)));
  const bar = score.indexOf(Math.max(...score)), drop = biggest.indexOf(Math.max(...biggest));
  return biggest[drop] - biggest[bar] > CLEARLY ? drop : bar;
}
function peaks(novel, fps) {
  const reach = Math.round(0.05 * fps), found = [], most = novel.reduce((high, value) => Math.max(high, value), 0.000000001);
  novel.forEach((value, frame) => {
    if (value < 1.2)
      return;
    for (let near = Math.max(0, frame - reach);near <= frame + reach; near++)
      if (novel[near] > value || novel[near] === value && near < frame)
        return;
    found.push({ frame, strength: Math.round(1000 * value / most) / 1000 });
  });
  return found;
}
function jumps(samples, rate, beats) {
  const step = 0.05, width = 0.25, levels = loudnessOver([samples], rate, width, step), end = samples.length / rate, beat = (beats.at(-1) - beats[0]) / (beats.length - 1);
  const usual = 10 * Math.log10(levels.reduce((sum, level2) => sum + 10 ** (level2 / 10), 0) / levels.length);
  const mean2 = (from, to) => {
    const part = levels.slice(Math.max(0, Math.round(from / step)), Math.round(to / step));
    return part.reduce((sum, level2) => sum + Math.max(usual - 25, level2), 0) / Math.max(1, part.length);
  };
  return beats.map((at) => {
    if (at < OVER * beat || at + OVER * beat > end)
      return null;
    const after = mean2(at, at + OVER * beat), jump = after - mean2(at - OVER * beat, at - width);
    return jump > JUMP && after > usual - 4 ? jump + 2 * Math.min(0, after - usual) : null;
  });
}
function findDrops(beats, jump, first) {
  const near = 4 * BAR;
  const least = Math.max(0, ...jump.filter((_, index) => index % BAR === first)) / 2;
  return beats.flatMap((at, index) => {
    if (jump[index] === null || jump[index] < least || index % BAR !== first)
      return [];
    for (let other = Math.max(0, index - near);other <= index + near; other++)
      if (other % BAR === first && (jump[other] ?? 0) > jump[index])
        return [];
    return [{ at, jump: jump[index] }];
  });
}

// src/cs2/music/hear.js
var STRETCH = 4;
var FADED = 6;
var short = (value) => Math.round(value * 1000) / 1000;
function endOf(energy) {
  const mean2 = (from) => {
    const part = energy.slice(from, from + STRETCH);
    return 10 * Math.log10(part.reduce((sum, level2) => sum + 10 ** (level2 / 10), 0) / part.length);
  };
  const levels = energy.slice(0, Math.max(1, energy.length - STRETCH + 1)).map((_, second) => mean2(second));
  const usual = 10 * Math.log10(energy.reduce((sum, level2) => sum + 10 ** (level2 / 10), 0) / energy.length);
  const last = levels.findLastIndex((level2) => level2 > usual - FADED);
  return Math.min(energy.length, last + STRETCH);
}
function hear(samples, rate) {
  const { bpm, beats, drops, best, energy } = analyse(samples, rate);
  return { bpm, beats: beats.map(short), drops: drops.map(short), best: best === null ? null : short(best), until: endOf(energy) };
}

// src/public/engine.js
var [PROBLEM, JSON_REPLY] = [0, 1];
var text = new TextDecoder;
var OK = 0;
var UNKNOWN = 52;
var [MISSING, CUT_SHORT] = [1, 2];
function system(memory) {
  const view = () => new DataView(memory().buffer);
  return {
    clock_time_get(_, __, at) {
      view().setBigUint64(at, BigInt(Math.round((performance.timeOrigin + performance.now()) * 1e6)), true);
      return OK;
    },
    random_get(at, length) {
      for (let from = 0;from < length; from += 65536)
        crypto.getRandomValues(new Uint8Array(memory().buffer, at + from, Math.min(65536, length - from)));
      return OK;
    },
    environ_sizes_get(count, size) {
      view().setUint32(count, 0, true);
      view().setUint32(size, 0, true);
      return OK;
    },
    environ_get: () => OK,
    fd_write(_, parts, count, written) {
      let [words, length] = ["", 0];
      for (let part = 0;part < count; part++) {
        const [at, size] = [view().getUint32(parts + part * 8, true), view().getUint32(parts + part * 8 + 4, true)];
        words += text.decode(new Uint8Array(memory().buffer, at, size));
        length += size;
      }
      console.warn(words.trimEnd());
      view().setUint32(written, length, true);
      return OK;
    },
    proc_exit(code) {
      throw new Error(`the demo reader stopped (${code})`);
    },
    sched_yield: () => OK
  };
}
function folder(memory, game) {
  return {
    read_at(name, length, at, to, size) {
      const path = text.decode(new Uint8Array(memory().buffer, name, length));
      const had = game?.(path, at, new Uint8Array(memory().buffer, to, size)) ?? null;
      if (had === null)
        return MISSING;
      return had === size ? OK : CUT_SHORT;
    }
  };
}
async function start(source, game) {
  let exports = null;
  const wasi = new Proxy(system(() => exports.memory), { get: (known, name) => known[name] ?? (() => UNKNOWN), has: () => true });
  const imports = { wasi_snapshot_preview1: wasi, game: folder(() => exports.memory, game) };
  const { instance } = source instanceof Response || source instanceof Promise ? await WebAssembly.instantiateStreaming(source, imports) : { instance: await WebAssembly.instantiate(source, imports) };
  exports = instance.exports;
  exports._initialize?.();
  function take(at) {
    const [kind, length] = new Uint32Array(exports.memory.buffer.slice(at, at + 8));
    const body = new Uint8Array(exports.memory.buffer, at + 8, length);
    try {
      if (kind === PROBLEM)
        throw new Error(text.decode(body));
      return kind === JSON_REPLY ? JSON.parse(text.decode(body)) : body.slice();
    } finally {
      exports.done(at);
    }
  }
  function call(name, given) {
    const bytes = given instanceof Uint8Array ? given : new TextEncoder().encode(typeof given === "string" ? given : JSON.stringify(given));
    const at = exports.room(bytes.length);
    new Uint8Array(exports.memory.buffer, at, bytes.length).set(bytes);
    return take(exports[name](at, bytes.length));
  }
  return {
    call,
    async read(pieces, size) {
      const at = exports.room(size);
      let had = 0;
      for await (const piece of pieces) {
        if (had + piece.length > size)
          throw new Error("the file changed while it was read");
        new Uint8Array(exports.memory.buffer, at + had, piece.length).set(piece);
        had += piece.length;
      }
      if (had < size)
        throw new Error("the file ended early");
      return take(exports.read_demo(at, size));
    },
    facts(checksum, pieces) {
      const size = pieces.reduce((sum, { length }) => sum + length, checksum.length);
      const at = exports.room(size);
      const room = new Uint8Array(exports.memory.buffer, at, size);
      let had = new TextEncoder().encodeInto(checksum, room).written;
      for (const piece of pieces) {
        room.set(piece, had);
        had += piece.length;
      }
      return take(exports.read_facts(at, size));
    },
    memory: () => exports.memory.buffer.byteLength
  };
}

// src/public/shelf.js
var NAME = "omarcs";
var VERSION = 2;
var STORES = ["matches", "kept", "movies"];
var settled = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
var opened = null;
function open() {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION);
    request.onupgradeneeded = () => STORES.filter((store) => !request.result.objectStoreNames.contains(store)).forEach((store) => request.result.createObjectStore(store));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  });
  return opened;
}
async function on(store, mode, act) {
  const work = (await open()).transaction(store, mode);
  return settled(act(work.objectStore(store)));
}
var kept = {
  get: (key) => on("kept", "readonly", (store) => store.get(key)),
  set: (key, value) => on("kept", "readwrite", (store) => store.put(value, key)),
  delete: (key) => on("kept", "readwrite", (store) => store.delete(key))
};
var matches = {
  all: () => on("matches", "readonly", (store) => store.getAll()),
  get: (id) => on("matches", "readonly", (store) => store.get(id)),
  set: (match) => on("matches", "readwrite", (store) => store.put(match, match.id)),
  delete: (id) => on("matches", "readwrite", (store) => store.delete(id))
};
var scripts = {
  async all() {
    const store = (await open()).transaction("movies", "readonly").objectStore("movies");
    const [names, files] = await Promise.all([settled(store.getAllKeys()), settled(store.getAll())]);
    return Object.fromEntries(names.map((name, index) => [name, files[index]]));
  },
  async change(files) {
    const work = (await open()).transaction("movies", "readwrite");
    const store = work.objectStore("movies");
    for (const [name, file] of Object.entries(files))
      file ? store.put(file, name) : store.delete(name);
    await new Promise((resolve, reject) => Object.assign(work, { oncomplete: resolve, onabort: () => reject(work.error) }));
  }
};
var persist = () => navigator.storage.persist?.().catch(() => false);
async function folder2(...path) {
  let at = await navigator.storage.getDirectory();
  for (const name of path)
    at = await at.getDirectoryHandle(name, { create: true });
  return at;
}
var demos = {
  async* keep(name, pieces, state) {
    let file = null;
    try {
      file = await (await (await folder2("demos")).getFileHandle(name, { create: true })).createSyncAccessHandle();
    } catch {}
    try {
      for await (const piece of pieces) {
        if (file) {
          try {
            if (file.write(piece) < piece.length)
              throw new Error("no room left");
          } catch {
            file.close();
            file = null;
          }
        }
        yield piece;
      }
      state.kept = Boolean(file);
    } finally {
      file?.close();
      if (!state.kept)
        await demos.delete(name);
    }
  },
  get: async (name) => (await (await folder2("demos")).getFileHandle(name)).getFile(),
  delete: async (name) => (await folder2("demos")).removeEntry(name).catch(() => {})
};
var facts = {
  async keep(id, pieces) {
    try {
      const file = await (await (await folder2("facts")).getFileHandle(id, { create: true })).createSyncAccessHandle();
      try {
        file.truncate(0);
        for (const piece of pieces)
          if (file.write(piece) < piece.length)
            throw new Error("no room left");
        return file.getSize();
      } finally {
        file.close();
      }
    } catch {
      await facts.delete(id);
      return null;
    }
  },
  get: async (id) => (await (await folder2("facts")).getFileHandle(id)).getFile(),
  delete: async (id) => (await folder2("facts")).removeEntry(id).catch(() => {})
};
var audio = {
  get: async (id) => (await (await folder2("songs")).getFileHandle(id)).getFile(),
  async set(id, contents) {
    const file = await (await (await folder2("songs")).getFileHandle(id, { create: true })).createWritable();
    await file.write(contents);
    await file.close();
  },
  delete: async (id) => (await folder2("songs")).removeEntry(id).catch(() => {})
};
var films = {
  get: (id, name) => folder2("films", id).then((at) => at.getFileHandle(name)).then((handle) => handle.getFile()).catch(() => null),
  writable: async (id, name) => (await (await folder2("films", id)).getFileHandle(name, { create: true })).createWritable(),
  async set(id, name, contents) {
    const file = await films.writable(id, name);
    await file.write(contents);
    await file.close();
  },
  delete: async (id, name = null) => (name === null ? (await folder2("films")).removeEntry(id, { recursive: true }) : (await folder2("films", id)).removeEntry(name)).catch(() => {})
};

// src/public/unpack.js
var [OWN, MORE] = [4 << 20, 5 << 18];
var workers = () => Math.min(8, Math.max(1, navigator.hardwareConcurrency - 1));
async function* piecesOf(stream, size, along = () => {}) {
  const reader = stream.getReader();
  try {
    let had = 0;
    for (;; ) {
      const { done, value } = await reader.read();
      if (done)
        return;
      yield value;
      along((had += value.length) / size);
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
async function unpack(pieces, size, module) {
  const { value: first, done } = await pieces.next();
  if (done)
    throw new Error("this file is empty");
  const all = async function* () {
    yield first;
    yield* pieces;
  }();
  if (String.fromCharCode(...first.subarray(0, 3)) !== "BZh")
    return { pieces: all, size };
  const crew = new Crew(module);
  try {
    const parts = await crew.unpack(all);
    const whole = parts.reduce((sum, { length }) => sum + length, 0);
    return { size: whole, pieces: function* () {
      while (parts.length)
        yield parts.shift();
    }() };
  } finally {
    crew.end();
  }
}

class Crew {
  parts = [];
  constructor(module) {
    this.all = Array.from({ length: workers() }, () => {
      const worker = new Worker("/unpacker.js", { type: "module" });
      worker.postMessage({ module });
      return worker;
    });
  }
  async unpack(pieces) {
    let held = new Uint8Array(OWN + MORE);
    let had = 0;
    for await (let piece of pieces) {
      while (had + piece.length > held.length) {
        held.set(piece.subarray(0, held.length - had), had);
        piece = piece.subarray(held.length - had);
        const next = new Uint8Array(held.length);
        next.set(held.subarray(OWN));
        await this.parts[this.parts.length - 2 * this.all.length];
        this.give(held, OWN);
        [held, had] = [next, MORE];
      }
      held.set(piece, had);
      had += piece.length;
    }
    this.give(held.slice(0, had), had);
    return Promise.all(this.parts);
  }
  give(bytes, own) {
    const worker = this.all[this.parts.length % this.all.length];
    const { port1: port, port2: theirs } = new MessageChannel;
    const part = new Promise((resolve, reject) => {
      port.onmessage = ({ data: { bytes: bytes2, problem } }) => {
        port.close();
        problem === undefined ? resolve(bytes2) : reject(new Error(problem));
      };
      worker.onerror = () => reject(new Error("the demo could not be unpacked"));
    });
    part.catch(() => {});
    this.parts.push(part);
    worker.postMessage({ bytes, own }, [theirs, bytes.buffer]);
  }
  end() {
    for (const worker of this.all)
      worker.terminate();
  }
}

// src/public/library.js
var CHUNK = 4096;
var read = async (address) => {
  const reply = await fetch(address);
  if (!reply.ok)
    throw new Error("this match is not here");
  return reply;
};

class Sample {
  constructor(id) {
    this.base = `/sample/${id}`;
  }
  json = (name) => read(`${this.base}/${name}.json`).then((reply) => reply.json());
  async about(path, query) {
    if (path === "ticks")
      return this.ticks(new URLSearchParams(query));
    return this.json(path || "report");
  }
  async ticks(asked) {
    const { first, last, width } = await (this.size ??= this.json("ticks"));
    const [from, to] = ["from", "to"].map((name) => Number(asked.get(name)));
    const all = new Uint8Array((to - from + 1) * width);
    const wanted = [];
    for (let chunk = Math.floor((Math.max(from, first) - first) / CHUNK);first + chunk * CHUNK <= Math.min(to, last); chunk++)
      wanted.push(chunk);
    await Promise.all(wanted.map(async (chunk) => {
      const bytes = new Uint8Array(await (await (this.chunks[chunk] ??= read(`${this.base}/ticks-${chunk}.bin`))).clone().arrayBuffer());
      const start2 = first + chunk * CHUNK;
      const skip = Math.max(0, from - start2) * width;
      all.set(bytes.subarray(skip, Math.max(skip, Math.min(bytes.length, (to + 1 - start2) * width))), Math.max(0, start2 - from) * width);
    }));
    return all;
  }
  chunks = {};
}
async function fromValve(code) {
  const reply = await fetch(`/demo/${encodeURIComponent(code)}`);
  if (!reply.ok)
    throw new Error((await reply.json().catch(() => ({}))).error ?? "The demo could not be fetched.");
  const { headers, body } = reply;
  return { stream: body, size: Number(headers.get("content-length")), name: headers.get("x-name"), played: headers.get("x-played-at") };
}
async function together2({ pieces, size }) {
  const all = new Uint8Array(size);
  let had = 0;
  for await (const piece of pieces) {
    if (had + piece.length > size)
      throw new Error("the file changed while it was read");
    all.set(piece, had);
    had += piece.length;
  }
  if (had < size)
    throw new Error("the file ended early");
  return all;
}
var FACTS = 1;
var isDemo = (bytes) => new TextDecoder().decode(bytes.subarray(0, 7)) === "PBDEMS2";
var hex = (bytes) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

class Library {
  constructor(engine, parser, module) {
    this.engine = engine;
    this.parser = parser;
    this.module = module;
    this.walls = false;
    this.open = null;
    this.line = Promise.resolve();
    this.samples = new Map;
  }
  inTurn(act) {
    const turn = this.line.then(act);
    this.line = turn.catch(() => {});
    return turn;
  }
  async read(demo) {
    const engine = await this.engine();
    const given = await together2(demo);
    const whole = isDemo(given) ? given : engine.call("unpacked", given);
    let found;
    try {
      found = await (await this.parser()).read([whole]);
    } catch (problem) {
      console.warn(`The parser gave up: ${problem.message}`);
      return { about: await engine.read([whole], whole.length), facts: null };
    }
    const about = engine.facts(hex(await crypto.subtle.digest("SHA-256", whole)), found.pieces);
    const size = await facts.keep(about.id, found.pieces);
    return { about, facts: size && { size, version: FACTS } };
  }
  add({ file, code, playedAt }, tell) {
    return this.inTurn(async () => {
      const { stream, size, name, played = playedAt } = code ? await fromValve(code) : { stream: file.stream(), size: file.size, name: file.name };
      tell({ size });
      persist();
      this.open = null;
      const [key, state] = [crypto.randomUUID(), {}];
      const pieces = demos.keep(key, piecesOf(stream, size, (part) => tell({ part })), state);
      const { about, facts: known } = await this.read(await unpack(pieces, size, await this.module));
      const before = await matches.get(about.id);
      if (before?.file)
        await demos.delete(before.file);
      this.open = { id: about.id, player: null };
      this.found = { id: about.id, map: about.map, players: about.players, file: state.kept ? key : null, facts: known, name, size, playedAt: played };
      return this.found;
    });
  }
  see({ id, player }) {
    return this.inTurn(async () => {
      const match = this.found?.id === id ? this.found : await matches.get(id);
      if (!match)
        throw new Error("this match is not in this browser");
      await this.bring(match);
      const seen = (await this.engine()).call("see_as", { steamId: player, playedAt: match.playedAt, name: match.name });
      this.open = { id, player };
      await matches.set({ ...match, player, ...seen });
      await kept.set("player", player);
      this.together = null;
      this.found = null;
      return { id };
    });
  }
  async bring(match) {
    if (this.open?.id === match.id)
      return;
    const known = match.facts?.version === FACTS && await facts.get(match.id).catch(() => null);
    if (known) {
      this.open = null;
      (await this.engine()).facts(match.report.checksum, [new Uint8Array(await known.arrayBuffer())]);
      this.open = { id: match.id, player: null };
      return;
    }
    if (!match.file)
      throw new Error("There was no room to keep this demo in the browser. Add it again to watch it.");
    this.open = null;
    const file = await demos.get(match.file).catch(() => {
      throw new Error("The browser has cleaned up this demo. Add it again to watch it.");
    });
    const read2 = await this.read(await unpack(piecesOf(file.stream(), file.size), file.size, await this.module));
    this.open = { id: match.id, player: null };
    match.facts = read2.facts;
    if (read2.facts && await matches.get(match.id))
      await matches.set(match);
  }
  prepare() {
    return this.inTurn(async () => {
      const old = (await matches.all()).filter((match) => match.file && match.facts?.version !== FACTS);
      for (const match of old) {
        this.open = null;
        await this.bring(match).catch(({ message }) => console.warn(message));
      }
      return old.length > 0;
    });
  }
  async movies(id) {
    const engine = await this.engine();
    engine.call("movies_open", { files: await scripts.all(), matches: [] });
    return engine.call("movies", id);
  }
  wait(milliseconds) {
    return new Promise((done) => setTimeout(done, milliseconds));
  }
  async remove({ id }) {
    const match = await matches.get(id);
    if (match?.file)
      await demos.delete(match.file);
    await facts.delete(id);
    await matches.delete(id);
    this.together = null;
  }
  async whose({ id }) {
    const { players, player } = await matches.get(id) ?? {};
    return players ? { players, player } : null;
  }
  async insights() {
    this.together ??= (async () => {
      const all = (await matches.all()).filter(({ insights }) => insights).sort((a, b) => a.playedAt.localeCompare(b.playedAt));
      const { all: view, ones } = (await this.engine()).call("coach", Object.fromEntries(all.map(({ id, insights }) => [id, insights])));
      return { ones, all: { ...view, progress: { total: all.length, ready: all.length, missing: {}, working: false }, order: all.map(({ id }) => id) } };
    })();
    this.together.catch(() => this.together = null);
    return this.together;
  }
  async sample(id) {
    this.known ??= read("/sample/index.json").then((reply) => reply.json(), () => []);
    if (!(await this.known).includes(id))
      return null;
    if (!this.samples.has(id))
      this.samples.set(id, new Sample(id));
    return this.samples.get(id);
  }
  async answer(address) {
    const [path, query = ""] = address.split("?");
    const [, , what, id, ...rest] = path.split("/");
    if (what === "matches" && !id) {
      const all = await matches.all();
      return { matches: all.map(({ headline }) => headline).sort((a, b) => b.playedAt.localeCompare(a.playedAt)) };
    }
    if (what === "insights" && !id)
      return (await this.insights()).all;
    if (what === "insights" && id === "progress")
      return (await this.insights()).all.progress;
    const match = await matches.get(id);
    const sample = !match && await this.sample(id);
    if (what === "insights")
      return sample ? sample.json("insights") : (await this.insights()).ones[id] ?? { missing: "gone" };
    if (what !== "matches")
      throw new Error(`there is no ${path} here`);
    if (sample)
      return sample.about(rest.join("/"), query);
    if (!match)
      throw new Error("This match is not in this browser.");
    if (!rest.length)
      return match.report;
    return this.inTurn(async () => {
      await this.bring(match);
      const engine = await this.engine();
      const blind = this.walls && !match.insights.geometry && this.open.walls === undefined;
      if (this.open.player !== match.player || blind) {
        const seen = engine.call("see_as", { steamId: match.player, playedAt: match.playedAt, name: match.name });
        this.open = { id: match.id, player: match.player, walls: this.walls ? seen.insights.geometry : undefined };
        if (seen.insights.geometry && !match.insights.geometry) {
          await matches.set({ ...match, ...seen });
          this.together = null;
        }
      }
      return engine.call("ask", `${rest.join("/")}${query && `?${query}`}`);
    });
  }
}

// src/public/writer.js
var LARGE = 1300000000;

class Writer {
  constructor(start2, files) {
    Object.assign(this, { start: start2, files, engine: null });
    this.line = Promise.resolve();
  }
  async open() {
    const [all, files] = await Promise.all([matches.all(), scripts.all()]);
    await Promise.all(all.map(async ({ id, facts: known }) => {
      const file = known && await facts.get(id).catch(() => null);
      if (file)
        this.files.set(`facts/${id}`, file);
      else
        this.files.delete(`facts/${id}`);
    }));
    const reports = all.filter(({ report }) => report).sort((a, b) => b.playedAt.localeCompare(a.playedAt));
    const engine = await this.start();
    engine.call("movies_open", { files, matches: reports.map(({ id, report }) => ({ ...report, facts: this.files.get(`facts/${id}`)?.size ?? null })) });
    return engine;
  }
  changed() {
    this.engine = null;
  }
  call({ name, given }) {
    const turn = this.line.then(async () => {
      this.engine ??= this.open();
      const engine = await this.engine;
      try {
        const answer = engine.call(name, given);
        if (answer.files)
          await scripts.change(answer.files);
        return answer;
      } catch (problem) {
        if (problem instanceof WebAssembly.RuntimeError)
          this.engine = null;
        throw problem;
      } finally {
        if (engine.memory() > LARGE)
          this.engine = null;
      }
    });
    this.line = turn.catch(() => {});
    return turn;
  }
}

// src/public/worker.js
var files = new Map;
var found = new Map;
var reader = new FileReaderSync;
function game(path, at, to) {
  const file = files.get(path) ?? found.get(path);
  if (!file)
    return null;
  const bytes = new Uint8Array(reader.readAsArrayBuffer(file.slice(at, at + to.length)));
  to.set(bytes);
  return bytes.length;
}
var compiled = WebAssembly.compileStreaming(fetch("/omarcs.wasm"));
compiled.catch(() => {});
var engine = null;
var ready = () => engine ??= compiled.then((module) => start(module, game));
var parser = null;
var startParser = () => parser ??= DemoReader.start(fetch("/parser.wasm"), { script: "/parts.js" });
var library = new Library(ready, startParser, compiled);
var writer = new Writer(() => compiled.then((module) => start(module, game)), found);
var workers2 = { demos: library, writer, music: { hear: async ({ samples, rate }) => hear(samples, rate) } };
var json = (value) => ({ status: 200, type: "application/json", body: JSON.stringify(value) });
var bytes = (body) => ({ status: 200, type: "application/octet-stream", body });
var roles = {
  demos: async (address) => {
    startParser().catch(() => parser = null);
    const answer = await library.answer(address);
    return answer instanceof Uint8Array ? bytes(answer) : json(answer);
  },
  writer: async (address) => {
    const [, id, rest] = address.match(/^\/api\/matches\/(\w+)\/(.+)$/);
    const answer = await writer.call({ name: "movie_ask", given: [id, rest] });
    return answer instanceof Uint8Array ? bytes(answer) : json(answer);
  },
  game: async (address) => {
    const answer = (await ready()).call("game", address.replace(/^\/api\//, ""));
    if (!(answer instanceof Uint8Array))
      return json(answer);
    const type = address.startsWith("/api/icon/") ? "image/svg+xml" : address.startsWith("/api/art/") ? "image/png" : null;
    return type ? { ...bytes(answer), type } : bytes(answer);
  },
  map: (address) => worldPart(address)
};
var world = null;
async function worldPart(address) {
  const [, name, sky, kind] = address.match(/^\/assets\/(\w+)(-sky)?\.(json|bin)$/);
  world ??= ready().then((engine2) => ({ ...engine2.call("open_map", name), left: new Set }));
  const [{ call }, { map, scenery, left }] = await Promise.all([ready(), world]);
  const part = sky ? scenery : map;
  if (kind === "json")
    return json(part.description);
  if (!left.size)
    [map, scenery].forEach((one) => one && left.add(one));
  let next = 0;
  return {
    status: 200,
    type: "application/octet-stream",
    piece() {
      if (next < part.lists.length)
        return call("map_list", [Boolean(sky), next++]);
      left.delete(part);
      return null;
    },
    after: () => left.size || postMessage("done")
  };
}
async function reply(port, asked) {
  const { piece, after, ...head } = await Promise.resolve().then(asked).catch(({ message }) => ({ status: 404, type: "application/json", body: JSON.stringify({ error: message }) }));
  port.onmessage = () => {
    try {
      const bytes2 = piece();
      port.postMessage({ bytes: bytes2 }, bytes2 ? [bytes2.buffer] : []);
      if (!bytes2)
        after();
    } catch ({ message }) {
      port.postMessage({ problem: message });
    }
  };
  port.postMessage(head, head.body instanceof Uint8Array ? [head.body.buffer] : []);
}
addEventListener("message", ({ data, ports: [port] }) => {
  if (data.files) {
    files = data.files;
    library.walls = true;
    writer.changed();
  }
  if (data.address)
    reply(port, () => roles[data.role](data.address));
  if (data.act) {
    workers2[data.role][data.act](data.given, (news) => port.postMessage({ news }))?.then((done) => port.postMessage({ done }), ({ message }) => port.postMessage({ problem: message }));
  }
});
