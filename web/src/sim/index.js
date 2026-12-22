// Nơi các hệ của phần sống ghi tên. Thứ tự ở đây là thứ tự chạy trong mỗi khung.
import { Surface } from './surface.js';
import { Props } from './props.js';
import { Mind } from './mind.js';
import { Shop } from './shop.js';
import { Talk } from './talk.js';
import { Tales } from './tales.js';
import { Fauna } from './fauna.js';
import { Sound } from './sound.js';
import { Inspect } from './inspect.js';
import { BikeSys } from '../actors/bike-sys.js';
export function install(sim) { for (const S of [Surface, BikeSys, Props, Fauna, Mind, Shop, Talk, Tales, Sound, Inspect]) sim.add(new S()); return sim; }
