// Who is signed in, which family they belong to, and helpers that match the app's
// own rules (people, categories, money format).
import { Firestore, idTokenFor } from "./firebase.js";
import { todayIn, nowTimeIn, DEFAULT_TZ, okZone } from "./dates.js";

// The only family collections this connector ever reads or writes. Everything else in the app
// (wallet, moods, mood sessions, locations, learn, profiles, notify, pushSubs) is off limits.
export const ALLOWED_COLLECTIONS = ["tasks", "events", "homework", "shopping", "shopFreq", "tx", "notes", "bills", "meals", "countdowns", "board", "alarms", "stars", "songs"];
const checkCol = name => { if (!ALLOWED_COLLECTIONS.includes(name)) throw new Error(`collection "${name}" is not one this connector may touch`); return name; };

const PRONOUNS = ["me", "i", "myself", "mine", "my"];
// Like the app's Quick add: the grown-ups show as Dad and Mum, and the usual family words find them.
const ROLE_WORDS = { mum: ["mum", "mom", "mummy", "mama"], dad: ["dad", "daddy", "papa"] };
// A parent the app never renamed, saved as Mummy or Daddy, is still the one "mum" or "dad" means.
// (Not Mama or Papa: those are often a grandparent.)
const PARENT_NAMES = { mum: ["mummy", "mumma", "mommy", "momma"], dad: ["daddy", "dada"] };
// A second profile of the same person, like the app's "Dad (Work)" next to "Dad (Home)": a people entry with of = the id
// of the person it belongs to. It is never the child, and plain "dad" means the main profile, not the second one.
const isAlt = p => !!p && p.of != null && +p.of !== +p.id;
const splitName = name => { const m = String(name ?? "").trim().match(/^(.*?)\s*\(([^)]+)\)\s*$/); return m && m[1] ? { bare: m[1].trim(), tag: m[2].trim() } : { bare: String(name ?? "").trim(), tag: "" }; };
/** Everything a person may be called, in lower case: their name, their earlier name (aka), first names, and mum or dad words. */
export function namesOf(p) {
  const name = String(p.name ?? "").trim(), aka = String(p.aka ?? "").trim(), { bare, tag } = splitName(name);
  if (isAlt(p)) return [...new Set([name, ...(tag ? [`${bare} ${tag}`, `${tag} ${bare}`] : [])].map(s => s.toLowerCase()).filter(s => s && !PRONOUNS.includes(s)))];
  return [...new Set([name, bare, bare.split(/\s+/)[0], aka, aka.split(/\s+/)[0], ...(ROLE_WORDS[bare.toLowerCase()] || [])].map(s => s.toLowerCase()).filter(s => s && !PRONOUNS.includes(s)))];
}
const akaOf = p => { const aka = String(p.aka ?? "").trim(); return aka && aka.toLowerCase() !== String(p.name ?? "").trim().toLowerCase() && !PRONOUNS.includes(aka.toLowerCase()) ? aka : ""; };

/** A problem with what was asked; the message is shown to Claude so it can fix the request. */
export class UserError extends Error {}

const familyIdCache = new Map(); // uid -> {fid, until}

export async function openFamily(cfg, env, session) {
  const tok = await idTokenFor(cfg, session.rt);
  const uid = tok.uid || session.uid;
  const fs = new Firestore(cfg, tok.idToken);
  let fid = null;
  const hit = familyIdCache.get(uid);
  if (hit && hit.until > Date.now()) fid = hit.fid;
  else {
    const user = await fs.get(["users", uid]);
    fid = user && typeof user.familyId === "string" ? user.familyId : null;
    if (fid) familyIdCache.set(uid, { fid, until: Date.now() + 60000 });
  }
  if (!fid) throw new UserError("This Happy Home account isn't part of a family yet. Open the Happy Home app, create or join the family with the family code, then try again.");
  const settings = await fs.get(["families", fid]);
  if (!settings) { familyIdCache.delete(uid); throw new UserError("Couldn't open your family in Happy Home. Open the app once to check you're still in the family, then try again."); }
  return new Family({ cfg, fs, uid, fid, settings, tz: familyZone(settings, env) });
}

/** The family's time zone: the app saves it in the family's own settings (tz, or push.tz from the notification set-up). HH_TZ is only a fallback. */
export function familyZone(settings, env = {}) {
  return okZone(settings && settings.tz) || okZone(settings && settings.push && settings.push.tz) || okZone(env.HH_TZ) || DEFAULT_TZ;
}

export class Family {
  constructor({ cfg, fs, uid, fid, settings, tz }) {
    Object.assign(this, { cfg, fs, uid, fid, settings, tz });
    this.today = todayIn(tz);
    this.nowTime = nowTimeIn(tz);
    this.peopleRaw = Array.isArray(settings.people) ? settings.people.filter(p => p && typeof p.id === "number") : [];
    const mine = this.peopleRaw.find(p => p.uid === uid);
    this.myPersonId = mine ? mine.id : 0;        // what the app stores in "by"
    this.meId = this.myPersonId || 1;            // the app's default "who"
    this.currency = settings.currency || "$";
    this.categories = Array.isArray(settings.categories) && settings.categories.length ? settings.categories.map(String) : ["Other"];
    this.budgets = settings.budgets && typeof settings.budgets === "object" ? settings.budgets : {};
  }
  col(name) { return ["families", this.fid, checkCol(name)]; }
  doc(name, id) { return ["families", this.fid, checkCol(name), id]; }

  /** People in the app's display order (settings.order, else newest first), a second profile straight after its person. */
  get people() {
    const raw = this.peopleRaw, alt = p => isAlt(p) && raw.some(q => q.id === +p.of), base = raw.filter(p => !alt(p)), ord = this.settings.order;
    let list;
    if (Array.isArray(ord) && ord.length) { const pos = id => { const i = ord.indexOf(id); return i < 0 ? 99 : i; }; list = [...base].sort((a, b) => pos(a.id) - pos(b.id)); }
    else list = [...base].reverse();
    const out = [];
    list.forEach(p => { out.push(p); raw.forEach(a => { if (alt(a) && +a.of === p.id) out.push(a); }); });
    raw.forEach(p => { if (!out.includes(p)) out.push(p); });
    return out;
  }
  get kidId() { const r = this.peopleRaw.filter(p => !isAlt(p)); return (r[2] || r[r.length - 1])?.id || this.meId; }
  name(id) { if (+id === 0) return "Family"; return this.peopleRaw.find(p => p.id === +id)?.name || "Someone"; }
  get myName() { return this.myPersonId ? this.name(this.myPersonId) : null; }
  /** "Joey, Mum (also called Aiko), Dad (you, also called Old)" */
  namesList({ you = true } = {}) {
    return this.people.map(p => { const extra = [you && p.id === this.myPersonId ? "you" : "", akaOf(p) ? `also called ${akaOf(p)}` : ""].filter(Boolean); return p.name + (extra.length ? ` (${extra.join(", ")})` : ""); }).join(", ");
  }

  /** Turn "Aiko", "me", "family", 2 ... into a person id. */
  who(input, { allowFamily = false, fallback } = {}) {
    if (input === undefined || input === null || String(input).trim() === "") return fallback;
    const raw = String(input).trim();
    const s = raw.toLowerCase().replace(/[\s.,!?;:]+$/, "").replace(/[’']s$/, "");
    if (/^\d+$/.test(s)) {
      const n = +s;
      if (n === 0 && allowFamily) return 0;
      if (this.peopleRaw.some(p => p.id === n)) return n;
    }
    if (["family", "everyone", "all", "whole family", "the family", "us", "all of us", "both", "nobody in particular"].includes(s)) {
      if (allowFamily) return 0;
      throw new UserError(`This needs one person, not the whole family. Choose one of: ${this.namesList()}.`);
    }
    if (PRONOUNS.includes(s)) return this.meId;
    const unknown = () => new UserError(`I don't know who "${raw.slice(0, 40)}" is in Happy Home. The family is: ${this.namesList()}${allowFamily ? ', or "Family" for everyone' : ""}.`);
    if (!s) throw unknown();                                  // just "?" or "'s" names nobody
    const low = v => String(v ?? "").trim().toLowerCase();
    const people = this.peopleRaw.map(p => {
      const name = low(p.name), bare = low(splitName(p.name).bare), extra = ROLE_WORDS[bare] || [];
      // For a part of a name, use real names only: "mo" is Molly, not Mum because of "mom".
      // A second profile ("Dad (Work)") answers only to its whole name, "dad work" or "work dad".
      return { id: p.id, name, aka: isAlt(p) ? "" : low(p.aka), first: isAlt(p) ? name : bare.split(/\s+/)[0], names: namesOf(p), partial: namesOf(p).filter(n => n === name || !extra.includes(n)) };
    });
    const one = list => (list.length === 1 ? list[0].id : null);
    // Whole names first, then the current first name, then earlier first names and the mum and dad words,
    // so a child called John still wins over Dad whose earlier name was John Smith.
    const whole = t => one(people.filter(p => p.name === t)) ?? one(people.filter(p => p.aka && !PRONOUNS.includes(p.aka) && p.aka === t))
      ?? one(people.filter(p => p.first === t)) ?? one(people.filter(p => p.names.includes(t)));
    let id = whole(s);                                        // "My Linh" is a name, not "my" + "Linh"
    if (id !== null) return id;
    const t = s.replace(/^(?:my|our|the)\s+/, "");            // "my mum" -> "mum"
    if (t !== s && (id = whole(t)) !== null) return id;
    // "Mum and Dad", "Aiko & Joey": Happy Home keeps one person on each item.
    const parts = t.split(/\s*(?:,|&|\+|\band\b)\s*/).filter(Boolean);
    if (parts.length > 1) {
      const found = [...new Set(parts.map(x => { const y = x.replace(/^(?:my|our|the)\s+/, ""); return PRONOUNS.includes(y) ? this.meId : whole(y); }).filter(x => x !== null))];
      if (found.length > 1) throw new UserError(`"${raw.slice(0, 40)}" is more than one person. Each item in Happy Home is for one person${allowFamily ? ', or "Family" for everyone' : ""}. The family is: ${this.namesList()}.`);
    }
    // The mum and dad words only ever match someone the app calls Mum or Dad, never "Momoko".
    const role = Object.keys(ROLE_WORDS).find(k => ROLE_WORDS[k].includes(t));
    if (role) { const r = one(people.filter(p => PARENT_NAMES[role].includes(p.name))); if (r !== null) return r; throw unknown(); }
    const starts = people.filter(p => p.partial.some(n => ((t.length >= 2 || n === p.name) && n.startsWith(t)) || (t !== s && n.startsWith(s)) || t.startsWith(n + " ")));
    if (starts.length === 1) return starts[0].id;
    const words = t.split(/\s+/);
    const word = people.filter(p => p.partial.some(n => words.includes(n)));
    if (word.length === 1) return word[0].id;
    throw unknown();
  }

  money(n) {
    const v = Math.abs(+n || 0).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? "-" : "") + this.currency + v;
  }

  /** Match a spending category the way the app does (exact name, then keywords, then Other). */
  category(input, note, { income = false } = {}) {
    const cats = income ? [...this.categories, "Salary"] : this.categories;
    const s = String(input || "").trim().toLowerCase();
    if (s) { const hit = cats.find(c => c.toLowerCase() === s); if (hit) return hit; }
    if (income && !s) return "Salary";
    const text = `${input || ""} ${note || ""}`;
    for (const [c, re] of Object.entries(CAT_WORDS)) if (re.test(text) && this.categories.includes(c)) return c;
    if (income) return this.categories.includes("Other") ? "Other" : "Salary";
    return this.categories.includes("Other") ? "Other" : this.categories[0];
  }
}

// The app's own keyword list (app.js CAT_WORDS) so receipts land in the same category.
const CAT_WORDS = {
  Groceries: /grocer|woolies|woolworths|coles|aldi|iga|supermarket|market|food shop/i,
  Transport: /petrol|fuel|uber|taxi|bus|train|parking|toll|opal|go card|car|rego|servo/i,
  Bills: /electric|power|gas bill|water|internet|phone|rent|insurance|bill|netflix|spotify|subscription/i,
  School: /school|uniform|book|excursion|tuition|fees|stationery/i,
  "Eating out": /lunch|dinner|breakfast|cafe|coffee|restaurant|takeaway|pizza|mcdonald|kfc|sushi|pho|maccas|bubble tea/i,
  Health: /doctor|dentist|chemist|pharmacy|medicine|physio|gp|optometrist/i,
  Fun: /movie|cinema|game|toy|gift|present|holiday|concert|netflix|zoo|park/i,
};
