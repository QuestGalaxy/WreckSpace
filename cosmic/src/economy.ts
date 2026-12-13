export const ores = {
  nova: [180, "Nova"],
  amber: [12, "Amber"],
  aqua: [25, "Prism"],
  pink: [34, "Amethyst"],
} as const;
export type Ore = keyof typeof ores;
export class Hold {
  limit = 80;
  items: Ore[] = [];
  sold: Ore[] = [];
  get value() {
    return this.items.reduce((s, m) => s + ores[m][0], 0);
  }
  take(drop: { ore: Ore; taken: boolean }) {
    if (drop.taken || this.items.length >= this.limit) return false;
    this.items.push(drop.ore);
    drop.taken = true;
    return true;
  }
  sell() {
    const v = this.value;
    this.sold.push(...this.items.splice(0));
    return v;
  }
}
