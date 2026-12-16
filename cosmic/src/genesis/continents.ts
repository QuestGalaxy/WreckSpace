import { Vector3 as V } from "three";
import type { M } from "../vox";
export const provinces = [
  "Golden Forest",
  "Crystal Caverns",
  "Ember Mountains",
  "Azure Ocean",
  "Sky Islands",
  "Blossom Valley",
  "Frost Peaks",
  "Amber Desert",
  "Mushroom Kingdom",
  "Shadow Grove",
  "Royal Hive",
  "Planet Core",
];
export const crustColors: M[] = [
  "grass",
  "ice",
  "orange",
  "mint",
  "leaf",
  "haze",
  "white",
  "cream",
  "cloud",
  "night",
  "gold",
  "ruby",
];
export const province = (x: number, z: number) =>
  Math.floor(((Math.atan2(z, x) + Math.PI) * 6) / Math.PI) % 12;
export const centerOf = (wide: boolean) => (wide ? greatCenter : oldCenter);
const oldCenter = new V(1450, -3520, -3060),
  greatCenter = new V(1450, -16320, -3060);
export const orbitRadius = (wide: boolean) => (wide ? 18100 : 4360);
