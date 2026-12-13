export const cards = {
  triple: [
    "Triple shot",
    "Fire three cubes at once.",
    "#5ff4ff",
    "M12 24V5m-4 5 4-6 4 6M7 23 3 12m-2 5 2-6 5 3m9 9 4-11m2 5-2-6-5 3",
  ],
  chain: [
    "Chain reaction",
    "Each hit triggers two extra blasts.",
    "#ffc450",
    "M14 2 4 14h7l-1 8L21 9h-8z",
  ],
  rare: [
    "Crystal hunter",
    "Some amber turns into Nova as you mine.",
    "#ff86cf",
    "M3 9 8 3h8l5 6-9 13zM3 9h18M8 3l4 19 4-19",
  ],
  gravity: [
    "Magnetic field",
    "Increase pickup range by 60%.",
    "#68ffbc",
    "M4 4v10a8 8 0 0 0 16 0V4h-5v10a3 3 0 0 1-6 0V4ZM4 9h5m6 0h5",
  ],
  meteor: [
    "Meteor drive",
    "Boost through breakable rocks.",
    "#ff9075",
    "M3 8 8 3m4 0L4 13m-1 6L12 9a6 6 0 1 1 3 11L6 22m7-7 3-3",
  ],
  vortex: [
    "Black hole",
    "Pull loot within 70 m into a vortex.",
    "#ca9cff",
    "M21 7C14-2 3 4 4 13s15 10 15 0c0-8-12-7-10 0 1 3 5 2 4-1",
  ],
  mega: [
    "Mega cube",
    "Every fourth cube blasts a wide crater.",
    "#ffdf67",
    "M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10",
  ],
} as const;
export type Power = keyof typeof cards;
export class Powers {
  active = new Set<Power>();
  offer: Power[] = [];
  next = 35;
  volleys = 0;
  vortex = 0;
  tick(elapsed: number, dt: number) {
    this.vortex = Math.max(0, this.vortex - dt);
    if (elapsed < this.next || this.offer.length) return;
    const pool = (Object.keys(cards) as Power[]).filter(
      (k) => !this.active.has(k),
    );
    this.next = Infinity;
    while (pool.length && this.offer.length < 3)
      this.offer.push(
        pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
      );
  }
  take(k: Power, elapsed: number) {
    if (!this.offer.includes(k)) return false;
    this.active.add(k);
    this.offer = [];
    this.next = elapsed + 35;
    return true;
  }
}
