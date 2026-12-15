import { CFG } from '../config.js';
import { COSMETICS, KINDS, KIND_NAMES, findItem, owns } from '../logic/cosmetics.js';
import { canAfford, formatCost } from '../logic/economy.js';
import * as Missions from '../logic/missions.js';
import * as Pass from '../logic/battlepass.js';
import { daysUntilNextWeek } from '../logic/dates.js';
import { h, onTap, pct } from './dom.js';
import { itemIcon, itemTier, itemSource, TIERS } from './wardrobeIcons.js';

/**
 * The three meta screens opened from the menu: Misiuni, Pass (battle pass) and Garderobă (skins,
 * trails, emoji with a 3D preview). They only READ the state through `meta` and change it through
 * `meta`'s methods, which are all safe against double taps.
 *
 * @param o.meta   Meta (logic/meta.js)
 * @param o.ui     UI (for toasts)
 * @param o.game   () => Game (preview + applying cosmetics; may be null if WebGL failed)
 * @param o.sfx    Sfx
 */

const RIDES = [
  ['snowboard', 'Snowboard', 0],
  ['skate', 'Skateboard', 1],
  ['bike', 'Bicicletă', 2],
  ['boat', 'Hidrobicicletă', 4],
];
const BEAR_MODES = [
  ['run', 'Aleargă', 0],
  ['swim', 'Înoată', 4],
  ['unicycle', 'Monociclu', 2],
  ['hydro', 'Hidro-monociclu', 4],
];
const KIND_ICON = { boy: '🧥', bear: '🐻', trail: '✨', emoji: '😀' };
const ITEM_PREFIX = { boy: 'Skin', bear: 'Skin de urs', trail: 'Trail', emoji: 'Emoji' };

/** "150 bănuți", "5 👑", "Skin: Schior din Poiana" */
export function rewardLabel(r) {
  if (!r) return '';
  if (r.item) {
    const it = findItem(r.item.kind, r.item.id);
    return `${ITEM_PREFIX[r.item.kind] ?? 'Obiect'}: ${it?.glyph ? `${it.glyph} ` : ''}${it?.name ?? r.item.id}`;
  }
  const parts = [];
  if (r.xp) parts.push(`${r.xp} XP`);
  if (r.coins) parts.push(`${r.coins} bănuți`);
  if (r.crowns) parts.push(`${r.crowns} 👑`);
  return parts.join(' + ');
}

/** Short text for a pass cell (its icon already says what kind of thing it is). */
function cellLabel(r) {
  if (r.item) return findItem(r.item.kind, r.item.id)?.name ?? r.item.id;
  if (r.crowns) return r.crowns === 1 ? '1 Coroană' : `${r.crowns} Coroane`;
  return `${r.coins} bănuți`;
}

/** Icon of a pass reward: a stack of coins, crowns, or the item's own glyph (CSS draws the rest). */
function rewardIcon(r) {
  if (r.coins) return h('span', { class: `cell-ico coin${r.coins >= 250 ? ' pile' : ''}` }, [h('i'), h('i'), h('i')]);
  if (r.crowns) return h('span', { class: `cell-ico crown${r.crowns >= 10 ? ' pile' : ''}`, text: '👑' });
  const it = findItem(r.item.kind, r.item.id);
  return h('span', { class: `cell-ico item ${r.item.kind}`, text: it?.glyph || KIND_ICON[r.item.kind] });
}

/** What was really given (list from Meta) as one line for a toast. */
export function grantedText(list) {
  const sum = { coins: 0, crowns: 0, xp: 0 };
  const items = [];
  for (const g of list || []) {
    if (g.type === 'item') {
      if (g.duplicate) {
        sum.coins += g.coins;
        items.push(`${g.name} (îl aveai deja: bănuți în schimb)`);
      } else items.push(`nou: ${g.name}`);
    } else sum[g.type] += g.amount;
  }
  const parts = [];
  if (sum.xp) parts.push(`+${sum.xp} XP`);
  if (sum.coins) parts.push(`+${sum.coins} bănuți`);
  if (sum.crowns) parts.push(`+${sum.crowns} 👑`);
  return [...parts, ...items].join(' · ');
}

export class MetaScreens {
  constructor({ meta, ui, game, sfx }) {
    this.meta = meta;
    this.ui = ui;
    this.game = game;
    this.sfx = sfx;
    const $ = (id) => document.getElementById(id);
    this.el = {
      start: $('screen-start'),
      missions: $('screen-missions'),
      pass: $('screen-pass'),
      wardrobe: $('screen-wardrobe'),
      missionTabs: $('mission-tabs'),
      missionNote: $('missions-note'),
      missionList: $('missions-list'),
      bonus: $('daily-bonus'),
      bonusText: $('daily-bonus-text'),
      bonusBtn: $('btn-daily-bonus'),
      passSeason: $('pass-season'),
      passDays: $('pass-days'),
      passTier: $('pass-tier'),
      passXp: $('pass-xp'),
      passFill: $('pass-fill'),
      passPremium: $('btn-pass-premium'),
      passClaimAll: $('btn-pass-claim-all'),
      passNote: $('pass-note'),
      passList: $('pass-list'),
      passFeatured: $('pass-featured'),
      passNext: $('pass-next'),
      passPremiumOn: $('pass-premium-on'),
      wardTabs: $('wardrobe-tabs'),
      wardRides: $('wardrobe-rides'),
      wardList: $('wardrobe-list'),
      wardName: $('wardrobe-name'),
      wardDesc: $('wardrobe-desc'),
      wardAction: $('btn-wardrobe-action'),
      wardInfo: $('wardrobe-info'),
      wardKind: $('wardrobe-kind'),
      wardRarity: $('wardrobe-rarity'),
      wardSource: $('wardrobe-source'),
      badgeMissions: $('badge-missions'),
      badgePass: $('badge-pass'),
      sidePassName: $('side-pass-name'),
      sidePassSub: $('side-pass-sub'),
      sidePassFill: $('side-pass-fill'),
      sidePassTier: $('side-pass-tier'),
      sideMissions: $('side-missions'),
    };
    this.open = null; // 'missions' | 'pass' | 'wardrobe' | null
    this.scope = 'daily';
    this.kind = 'boy';
    this.selected = null; // item id selected in the wardrobe
    this.previewRide = null;
    this.cards = null; // {kind, els: Map(id -> card)}: the wardrobe cards, built once per tab
    this.shownItem = null; // "kind/id" on the model, to play the change animation only on a real change

    for (const b of document.querySelectorAll('[data-back]')) onTap(b, () => this.close());
    onTap(this.el.bonusBtn, () => this.claim(() => this.meta.claimDailyBonus()));
    onTap(this.el.passPremium, () => this.buyPremium());
    onTap(this.el.passClaimAll, (ev) => {
      const before = new Set(this.meta.pass.claimed.free.map((t) => `free${t}`).concat(this.meta.pass.claimed.premium.map((t) => `premium${t}`)));
      const box = ev.currentTarget.getBoundingClientRect();
      const g = this.meta.claimAllPass();
      if (!g.length) return;
      this.afterGrant(g);
      this.burst(box.left + box.width / 2, box.top + box.height / 2, true);
      // every tier that was just claimed pops, one after the other
      let k = 0;
      for (const cell of this.el.passList.querySelectorAll('.cell.claimed')) {
        if (before.has(cell.dataset.track + cell.dataset.tier)) continue;
        cell.style.setProperty('--pop', `${Math.min(k++, 14) * 40}ms`);
        cell.classList.add('pop');
      }
    });
    onTap(this.el.wardAction, () => this.wardrobeAction());

    // tabs
    for (const scope of Missions.SCOPES) {
      this.el.missionTabs.appendChild(onTap(h('button', { class: 'tab', text: Missions.SCOPE_NAMES[scope], attrs: { type: 'button', role: 'tab', 'data-scope': scope } }), () => {
        this.scope = scope;
        this.renderMissions();
      }));
    }
    for (const kind of KINDS) {
      this.el.wardTabs.appendChild(onTap(h('button', { class: 'tab', text: `${KIND_ICON[kind]} ${KIND_NAMES[kind]}`, attrs: { type: 'button', role: 'tab', 'data-kind': kind } }), () => this.showKind(kind)));
    }
  }

  // ---- open / close ------------------------------------------------------------------------------

  show(name) {
    if (!['missions', 'pass', 'wardrobe'].includes(name)) return;
    this.meta.sync();
    this.hideScreens();
    this.open = name;
    this.el.start.hidden = true;
    this.el[name].hidden = false;
    if (name === 'missions') this.renderMissions();
    else if (name === 'pass') {
      this.renderPass();
      // open on the current tier (the progress marker), centred in the road
      const list = this.el.passList;
      const target = list.querySelector('.pass-row.current') ?? list.querySelector('.pass-row:last-child');
      if (target) list.scrollTop = Math.max(0, target.offsetTop - (list.clientHeight - target.offsetHeight) / 2);
      // opening animation: rows slide in from the current tier outwards, the XP bar fills up
      const screen = this.el.pass;
      screen.classList.remove('intro');
      void screen.offsetWidth;
      screen.classList.add('intro');
      clearTimeout(this.introTimer);
      this.introTimer = setTimeout(() => screen.classList.remove('intro'), 1400);
    } else {
      this.previewRide = null;
      this.showKind(this.kind);
    }
    this.refreshWallet();
  }

  hideScreens() {
    for (const k of ['missions', 'pass', 'wardrobe']) this.el[k].hidden = true;
    if (this.open === 'wardrobe') this.leaveWardrobe();
    this.open = null;
  }

  /** Back to the start screen. */
  close() {
    if (!this.open) return;
    this.hideScreens();
    this.el.start.hidden = false;
    this.refreshMenu();
  }

  /** Called when a run starts etc.: the sub-screens must not stay on top. */
  closeSilently() {
    this.hideScreens();
  }

  /** Re-render whatever is on screen (after a sync, a save from another tab...). */
  refresh() {
    this.refreshMenu();
    if (this.open === 'missions') this.renderMissions();
    else if (this.open === 'pass') this.renderPass();
    else if (this.open === 'wardrobe') this.renderWardrobe();
  }

  // ---- menu: wallet, badges, side panel -----------------------------------------------------------

  refreshWallet() {
    const w = this.meta.wallet;
    for (const el of document.querySelectorAll('[data-wallet]')) {
      const text = String(w[el.dataset.wallet] ?? 0);
      if (el.textContent === text) continue;
      el.textContent = text;
      if (el.offsetParent === null) continue; // not on screen
      // the amount changed in front of the player: a small bump of the chip
      const chip = el.closest('.chip') ?? el;
      chip.classList.remove('bump');
      void chip.offsetWidth;
      chip.classList.add('bump');
    }
  }

  refreshMenu() {
    this.refreshWallet();
    const b = this.meta.badges();
    for (const [el, n] of [
      [this.el.badgeMissions, b.missions],
      [this.el.badgePass, b.pass],
    ]) {
      el.hidden = n <= 0;
      el.textContent = String(n);
    }
    const info = this.meta.passInfo();
    this.el.sidePassName.textContent = info.name;
    this.el.sidePassSub.textContent = `Treapta ${info.tier} din ${CFG.pass.tiers} · ${this.daysText(info.daysLeft)}`;
    this.el.sidePassFill.style.width = pct(info.done ? 1 : info.into / info.need);
    this.el.sidePassTier.textContent = String(info.tier);
    const list = this.el.sideMissions;
    list.replaceChildren();
    for (const e of this.meta.missions.daily.list) {
      const goal = Missions.goalOf('daily', e);
      const done = e.progress >= goal;
      list.appendChild(
        h('li', { class: done ? 'done' : '', attrs: { style: `--p:${pct(Math.min(e.progress, goal) / goal)}` } }, [h('span', { text: Missions.describe('daily', e) }), h('b', { text: e.claimed ? '✓' : done ? 'gata!' : `${Math.min(e.progress, goal)}/${goal}` })]),
      );
    }
  }

  daysText(n) {
    return n === 1 ? 'ultima zi' : `mai sunt ${n} zile`;
  }

  afterGrant(granted) {
    this.sfx?.claim?.();
    const text = grantedText(granted);
    if (text) this.ui.toast(text, 'good');
    // a skin or trail won from the pass may now be equipped; nothing changes on the model by itself
    this.refresh();
  }

  claim(fn) {
    const granted = fn();
    if (granted) this.afterGrant(granted);
  }

  // ---- missions ---------------------------------------------------------------------------------

  renderMissions() {
    const ms = this.meta.missions;
    for (const t of this.el.missionTabs.children) t.classList.toggle('on', t.dataset.scope === this.scope);
    const scope = this.scope;
    this.el.missionNote.textContent =
      scope === 'daily'
        ? 'Se schimbă în fiecare zi, la miezul nopții (după ceasul telefonului).'
        : scope === 'weekly'
          ? `Se schimbă lunea (${this.daysText(daysUntilNextWeek(this.meta.now()))}).`
          : 'Fiecare trebuie îndeplinită într-o singură cursă. După revendicare apare una nouă.';
    const list = this.el.missionList;
    list.replaceChildren();
    for (const e of ms[scope].list) {
      const goal = Missions.goalOf(scope, e);
      const done = e.progress >= goal;
      const btn = e.claimed
        ? h('span', { class: 'claimed', text: 'Revendicat ✓' })
        : onTap(h('button', { class: 'btn small primary', text: 'Revendică', attrs: { type: 'button', 'data-claim': e.id } }), () => this.claim(() => this.meta.claimMission(scope, e.id)));
      if (!e.claimed) btn.disabled = !done;
      list.appendChild(
        h('li', { class: `mission${done ? ' done' : ''}${e.claimed ? ' claimed' : ''}` }, [
          h('div', { class: 'mission-main' }, [
            h('span', { class: 'mission-text', text: Missions.describe(scope, e) }),
            h('span', { class: 'mission-reward', text: rewardLabel(Missions.rewardOf(scope)) }),
            h('span', { class: 'xp-bar' }, [h('span', { attrs: { style: `width:${pct(e.progress / goal)}` } })]),
            h('span', { class: 'mission-count', text: `${Math.min(e.progress, goal)} / ${goal}` }),
          ]),
          btn,
        ]),
      );
    }
    const bonus = scope === 'daily';
    this.el.bonus.hidden = !bonus;
    if (bonus) {
      const claimed = ms.daily.bonusClaimed;
      this.el.bonusText.textContent = `Bonus pentru toate cele ${ms.daily.list.length} misiuni zilnice: ${rewardLabel(CFG.missions.reward.dailyBonus)}`;
      this.el.bonusBtn.textContent = claimed ? 'Revendicat ✓' : 'Revendică';
      this.el.bonusBtn.disabled = claimed || !Missions.dailyBonusReady(ms);
    }
  }

  // ---- battle pass ------------------------------------------------------------------------------

  renderPass() {
    const info = this.meta.passInfo();
    const pass = this.meta.pass;
    const e = this.el;
    const tiers = CFG.pass.tiers;
    // "Sezonul 2: Mărțișor pe Republicii" -> small kicker + big season name
    const cut = info.name.indexOf(': ');
    e.passSeason.replaceChildren(
      h('span', { class: 'pass-kicker', text: cut > 0 ? info.name.slice(0, cut) : 'Sezon' }),
      h('span', { class: 'pass-name', text: cut > 0 ? info.name.slice(cut + 2) : info.name }),
    );
    // plain information, no countdown
    e.passDays.textContent = info.daysLeft === 1 ? 'Ultima zi a sezonului' : `Mai sunt ${info.daysLeft} zile`;
    e.passTier.textContent = String(info.tier);
    e.passNext.textContent = String(Math.min(tiers, info.tier + 1));
    e.passNext.parentElement.classList.toggle('done', info.done);
    e.passXp.textContent = info.done ? 'Pass terminat!' : `${info.into} / ${info.need} XP`;
    e.passFill.style.width = pct(info.done ? 1 : info.into / info.need);
    const cost = CFG.pass.premiumCost;
    const canBuy = canAfford(this.meta.wallet, { crowns: cost });
    e.passPremium.hidden = info.premium;
    e.passPremiumOn.hidden = !info.premium;
    e.passPremium.disabled = !canBuy;
    e.passPremium.replaceChildren(
      h('span', { class: 'pp-ico', text: '👑' }),
      h('span', { class: 'pp-text' }, [h('b', { text: 'Premium' }), h('span', { text: 'Deblochează' })]),
      h('span', { class: 'pp-price', text: `${cost} 👑` }),
    );
    e.passClaimAll.disabled = info.claimable === 0;
    e.passClaimAll.textContent = info.claimable ? `Revendică tot (${info.claimable})` : 'Revendică tot';
    e.passNote.textContent = info.premium
      ? 'Pista premium este deblocată în acest sezon.'
      : canBuy
        ? 'Pista premium se cumpără doar cu Coroane câștigate în joc. Nu există plăți cu bani reali.'
        : `Îți mai trebuie ${cost - this.meta.wallet.crowns} 👑 (din misiuni, din pass și, rar, din curse). Nu există plăți cu bani reali.`;
    const reached = info.tier;

    // The two big rewards of the season (the only skins of the pass), always in view at the bottom.
    const feat = Pass.featuredRewards();
    e.passFeatured.replaceChildren();
    for (const track of Pass.TRACKS) {
      const f = feat[track];
      const it = findItem(f.item.kind, f.item.id);
      const claimed = pass.claimed[track].includes(f.tier);
      const can = Pass.canClaim(pass, f.tier, track);
      const locked = track === 'premium' && !pass.premium;
      const state = claimed ? 'Al tău ✓' : can ? 'Gata de revendicat!' : locked ? `🔒 Premium · treapta ${f.tier}` : `Treapta ${f.tier} · mai ai ${Math.max(0, f.tier - reached)}`;
      e.passFeatured.appendChild(
        onTap(
          h('button', { class: `feat ${track}${claimed ? ' claimed' : ''}${can ? ' can' : ''}${locked ? ' locked' : ''}`, attrs: { type: 'button', 'data-feat': track } }, [
            h('span', { class: 'feat-ico', text: KIND_ICON[f.item.kind] }),
            h('span', { class: 'feat-body' }, [
              h('span', { class: 'feat-track', text: track === 'free' ? 'Gratuit' : 'Premium' }),
              h('span', { class: 'feat-name', text: it?.name ?? '' }),
              h('span', { class: 'feat-state', text: state }),
            ]),
          ]),
          () => e.passList.querySelector(`.pass-row[data-tier="${f.tier}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
        ),
      );
    }

    // The road: one row per tier, free card | gold diamond on the path | premium card.
    // `x` is the progress along the path in tiers (tier n sits at x = n); each row lights the part
    // of the path it covers ([n - 0.5, n + 0.5]) and the row that holds x carries the marker.
    const list = e.passList;
    const keep = list.scrollTop; // a claim re-renders the road: stay where the player is looking
    list.replaceChildren();
    const x = info.done ? tiers : Math.max(0.5, reached + info.into / info.need);
    const focus = Math.min(tiers, reached + 1); // the row the list opens on
    for (const row of Pass.rewardTable()) {
      const cells = Pass.TRACKS.map((track) => this.passCell(row, track, pass));
      const t = row.tier;
      const node = h('span', { class: 'tier-node' }, [h('b', { class: 'tier-num', text: t })]);
      const li = h('li', { class: `pass-row${t <= reached ? ' reached' : ''}${t === focus ? ' current' : ''}${t === tiers ? ' last' : ''}`, attrs: { 'data-tier': t } }, [cells[0], node, cells[1]]);
      li.style.setProperty('--i', String(Math.min(12, Math.abs(t - focus)))); // stagger of the opening animation
      li.style.setProperty('--lit', String(Math.min(1, Math.max(0, x - (t - 0.5)))));
      if (!info.done && x >= t - 0.5 && x < t + 0.5) {
        const marker = h('span', { class: 'pass-marker', attrs: { 'aria-hidden': 'true' } }, [h('span', { text: '🏃' })]);
        marker.style.top = `${Math.min(100, (x - t + 0.5) * 100)}%`;
        li.appendChild(marker);
      }
      list.appendChild(li);
    }
    if (keep) list.scrollTop = keep;
  }

  /** One reward card of the road (a button when it can be claimed). */
  passCell(row, track, pass) {
    const claimed = pass.claimed[track].includes(row.tier);
    const can = Pass.canClaim(pass, row.tier, track);
    const lockedPremium = track === 'premium' && !pass.premium;
    const r = row[track];
    const big = !!r.item && (r.item.kind === 'boy' || r.item.kind === 'bear');
    const cls = `cell ${track}${claimed ? ' claimed' : ''}${can ? ' can' : ''}${lockedPremium ? ' locked' : ''}${big ? ' big' : ''}`;
    const kids = [rewardIcon(r)];
    if (r.item) kids.push(h('span', { class: 'cell-kind', text: big ? 'Skin' : KIND_NAMES[r.item.kind] ?? '' }));
    kids.push(h('span', { class: 'cell-reward', text: cellLabel(r) }));
    const attrs = { 'data-tier': row.tier, 'data-track': track };
    if (can) {
      kids.push(h('span', { class: 'cell-state', text: 'Revendică' }));
      return onTap(h('button', { class: cls, attrs: { type: 'button', ...attrs } }, kids), (ev) => this.claimPassCell(row.tier, track, ev));
    }
    kids.push(h('span', { class: 'cell-state', text: claimed ? '✓' : lockedPremium ? '🔒' : '' }));
    return h('div', { class: cls, attrs }, kids);
  }

  /** Claim one tier, with a little celebration where the finger is. */
  claimPassCell(tier, track, ev) {
    const box = ev?.currentTarget?.getBoundingClientRect?.();
    const granted = this.meta.claimPass(tier, track);
    if (!granted) return;
    this.afterGrant(granted);
    if (box) this.burst(box.left + box.width / 2, box.top + box.height / 2, track === 'premium');
    this.el.passList.querySelector(`.cell[data-tier="${tier}"][data-track="${track}"]`)?.classList.add('pop');
  }

  /** Confetti: a few coloured bits flying out of a point (pure CSS animation, removed afterwards). */
  burst(x, y, gold = false) {
    const layer = document.getElementById('fx');
    if (!layer || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const colors = gold ? ['#ffe27a', '#ffb300', '#fff', '#ff8fe0'] : ['#2ec4f1', '#7df0c2', '#fff', '#ffcf3f'];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.5;
      const d = 46 + Math.random() * 60;
      const bit = h('i', { class: 'confetti' });
      bit.style.left = `${x}px`;
      bit.style.top = `${y}px`;
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty('--dx', `${Math.cos(a) * d}px`);
      bit.style.setProperty('--dy', `${Math.sin(a) * d - 20}px`);
      bit.style.setProperty('--rot', `${(Math.random() - 0.5) * 720}deg`);
      layer.appendChild(bit);
      setTimeout(() => bit.remove(), 900);
    }
  }

  buyPremium() {
    const res = this.meta.buyPremiumPass();
    if (res.ok) {
      this.sfx?.claim?.();
      this.ui.toast('Pista premium este deblocată!', 'good');
    } else {
      this.sfx?.deny?.();
      if (res.reason === 'funds') this.ui.toast('Nu ai destule Coroane.', 'warn');
    }
    this.refresh();
  }

  // ---- wardrobe ---------------------------------------------------------------------------------

  showKind(kind) {
    this.kind = kind;
    this.selected = this.meta.cosmetics.equipped[kind];
    this.previewRide = null;
    this.cards = null;
    this.renderWardrobe();
    this.applyPreview();
  }

  /** Select a card: the model shows it (not equipped) and the info block follows. */
  pickItem(id) {
    if (id === this.selected) return;
    this.selected = id;
    this.renderWardrobe();
    this.applyPreview();
  }

  /** The tile of one item (portrait card: rarity colour, its own icon, name, price / state). */
  _card(kind, it) {
    const card = h('button', { class: `card tier-${itemTier(it)}`, attrs: { type: 'button', 'data-item': it.id } }, [
      h('span', { class: 'card-art' }, [itemIcon(kind, it)]),
      h('span', { class: 'card-name', text: it.name }),
      h('span', { class: 'card-tag' }),
      h('span', { class: 'card-check', text: '✓', attrs: { 'aria-hidden': 'true' } }),
    ]);
    return onTap(card, () => this.pickItem(it.id));
  }

  renderWardrobe() {
    const kind = this.kind;
    const cos = this.meta.cosmetics;
    for (const t of this.el.wardTabs.children) t.classList.toggle('on', t.dataset.kind === kind);
    // ride / mode chips: look at the skin on every ride (boy) or in every mode (bear)
    const chips = this.el.wardRides;
    chips.replaceChildren();
    const options = kind === 'bear' ? BEAR_MODES : kind === 'emoji' ? [] : RIDES;
    for (const [id, name] of options) {
      chips.appendChild(
        onTap(h('button', { class: `level-chip${this.previewRide === id ? ' on' : ''}`, text: name, attrs: { type: 'button', 'data-ride': id } }), () => {
          this.previewRide = this.previewRide === id ? null : id;
          this.renderWardrobe();
          this.applyPreview();
        }),
      );
    }
    chips.hidden = options.length === 0;
    // cards: built once per tab and then only updated (keeps the scroll position and lets the
    // selected card animate its lift instead of popping in as a new element)
    const list = this.el.wardList;
    if (this.cards?.kind !== kind) {
      const els = new Map();
      list.replaceChildren();
      for (const it of COSMETICS[kind]) {
        const c = this._card(kind, it);
        els.set(it.id, c);
        list.appendChild(c);
      }
      this.cards = { kind, els };
      list.dataset.kind = kind;
    }
    for (const it of COSMETICS[kind]) {
      const c = this.cards.els.get(it.id);
      const own = owns(cos, kind, it.id);
      const equipped = cos.equipped[kind] === it.id;
      c.classList.toggle('on', this.selected === it.id);
      c.classList.toggle('own', own);
      c.classList.toggle('locked', !own);
      c.classList.toggle('equipped', equipped);
      const tag = equipped ? 'Echipat' : own ? 'Al tău' : formatCost(it.price).replace(/ Coroan(e|ă)/, ' 👑');
      const tagEl = c.querySelector('.card-tag');
      if (tagEl.textContent !== tag) tagEl.textContent = tag;
    }
    const sel = this.cards.els.get(this.selected);
    if (sel && this.open === 'wardrobe') {
      // keep the selected card fully visible inside the list only (scrollIntoView could also move
      // the screens behind it)
      const l = list.getBoundingClientRect();
      const r = sel.getBoundingClientRect();
      if (r.left < l.left) list.scrollLeft -= l.left - r.left + 8;
      else if (r.right > l.right) list.scrollLeft += r.right - l.right + 8;
      if (r.top < l.top) list.scrollTop -= l.top - r.top + 8;
      else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom + 8;
    }

    const it = findItem(kind, this.selected) ?? COSMETICS[kind][0];
    const own = owns(cos, kind, it.id);
    const equipped = cos.equipped[kind] === it.id;
    const tier = itemTier(it);
    this.el.wardKind.textContent = ITEM_PREFIX[kind];
    this.el.wardRarity.textContent = TIERS[tier];
    this.el.wardRarity.className = `ward-rarity tier-${tier}`;
    this.el.wardSource.textContent = itemSource(kind, it, this.meta.pass.season);
    this.el.wardName.textContent = it.name;
    this.el.wardDesc.textContent = it.desc;
    const btn = this.el.wardAction;
    let state;
    if (equipped) {
      btn.textContent = 'Echipat ✓';
      btn.disabled = true;
      state = 'equipped';
    } else if (own) {
      btn.textContent = 'Echipează';
      btn.disabled = false;
      state = 'equip';
    } else {
      const ok = canAfford(this.meta.wallet, it.price);
      btn.textContent = ok ? `Cumpără · ${formatCost(it.price)}` : `Costă ${formatCost(it.price)}`;
      btn.disabled = !ok;
      state = ok ? (it.price?.crowns ? 'buy crown' : 'buy') : 'poor';
    }
    btn.className = `btn ward-action ${state}`;
  }

  wardrobeAction() {
    const kind = this.kind;
    const id = this.selected;
    if (!id) return;
    if (!owns(this.meta.cosmetics, kind, id)) {
      const res = this.meta.buy(kind, id);
      if (!res.ok) {
        this.sfx?.deny?.();
        if (res.reason === 'funds') this.ui.toast('Nu ai destul pentru acest obiect.', 'warn');
        this.renderWardrobe();
        return;
      }
      this.ui.toast(`Ai cumpărat: ${findItem(kind, id).name}`, 'good');
    }
    const equippedNow = this.meta.equip(kind, id);
    if (equippedNow) this.sfx?.claim?.();
    this.refreshWallet();
    this.renderWardrobe();
    this.applyPreview();
    if (equippedNow) {
      // equipping is celebrated a bit more than a preview: the model pops again + a shine on the card
      this._shine(this.cards?.els.get(id));
      this._shine(this.el.wardInfo);
      this.game()?.previewPop?.(kind, true);
    }
  }

  /** Restart a one-shot CSS animation class (the light sweep over a card / the info block). */
  _shine(el) {
    if (!el) return;
    el.classList.remove('shine');
    void el.offsetWidth; // (restart the CSS animation)
    el.classList.add('shine');
  }

  /** Show the selected item on the 3D model (without equipping it). */
  applyPreview() {
    const g = this.game();
    if (!g || this.open !== 'wardrobe') return;
    const eq = this.meta.cosmetics.equipped;
    const kind = this.kind;
    const sel = this.selected;
    g.playerView.setSkin(kind === 'boy' ? sel : eq.boy);
    g.bearView.setSkin(kind === 'bear' ? sel : eq.bear);
    g.trailId = kind === 'trail' ? sel : eq.trail;
    const table = kind === 'bear' ? BEAR_MODES : RIDES;
    const opt = table.find((o) => o[0] === this.previewRide);
    // the level behind the model matches the ride (water for the boats...); back to the chosen one otherwise
    g.applyBiome(opt ? opt[2] : g.startBiome);
    if (kind === 'bear') g.setPreview({ kind: 'bear', mode: opt?.[0] });
    else g.setPreview({ kind: 'boy', ride: opt?.[0] });
    // skin-change animation (spin + squash/stretch pop + light ring), only when the item changed
    const key = `${kind}/${sel}`;
    if (key !== this.shownItem) {
      if (this.shownItem && this.shownItem.split('/')[0] === kind) {
        g.previewPop?.(kind, false);
        this._shine(this.el.wardInfo);
      }
      this.shownItem = key;
    }
    if (kind === 'emoji') {
      const glyph = findItem('emoji', sel)?.glyph;
      if (glyph) this.ui.toast(glyph, 'emoji');
    }
  }

  leaveWardrobe() {
    this.shownItem = null;
    this.cards = null;
    const g = this.game();
    if (!g) return;
    g.applyBiome(g.startBiome);
    g.setPreview(null);
    g.applyCosmetics(); // back to what is really equipped
  }
}
