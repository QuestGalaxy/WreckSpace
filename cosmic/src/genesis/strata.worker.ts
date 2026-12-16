import { strata } from "./strata";
const field = strata();
postMessage(field, { transfer: [field.buffer] });
