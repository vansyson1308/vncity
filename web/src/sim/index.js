// Nơi các hệ của phần sống ghi tên. Thứ tự ở đây là thứ tự chạy trong mỗi khung.
import { Surface } from './surface.js';
import { WetField } from '../engine/puddles.js';
import { Storm } from './storm.js';
import { Scraps } from '../engine/scraps.js';
import { Props } from './props.js';
import { Mind } from './mind.js';
import { Shop } from './shop.js';
import { Talk } from './talk.js';
import { Tales } from './tales.js';
import { Fauna } from './fauna.js';
import { Rhythm } from './rhythm.js';
import { Critters } from '../engine/critters.js';
import { Inspect } from './inspect.js';
export function install(sim) { for (const S of [Surface, WetField, Storm, Scraps, Props, Fauna, Critters, Rhythm, Mind, Shop, Talk, Tales, Inspect]) sim.add(new S()); return sim; }
