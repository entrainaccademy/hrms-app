import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

const INK = '#2A1A13';
const SHIRT = colors.secondary;
const SHIRT_DARK = '#6F4C38';
const SKIN = '#FFFFFF';
const SHADE = '#DDD5CE';
const LEAF = '#B39A86';
const outline = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' };

const LEAVES = 'M0 0 C-4 -30 -16 -50 -38 -58 C-36 -34 -28 -14 -12 0 Z M-4 0 C-14 -28 -6 -62 -2 -82 C10 -60 12 -28 8 0 Z';

// Login artwork: a staff member at a laptop, drawn in the Mireva palette. Decorative only.
export default function LoginIllustration({ width = '100%', height = '100%' }) {
  return (
    <Svg width={width} height={height} viewBox="60 135 472 442" accessible={false}>
      <Ellipse cx="296" cy="445" rx="228" ry="130" fill="#DCCFC3" />

      {/* Neck */}
      <Path d="M272 280 L272 326 Q294 352 316 326 L316 280 Z" fill={SKIN} {...outline} />
      <Path d="M274 288 Q294 322 315 288 L315 302 Q294 326 274 302 Z" fill={INK} />

      {/* Raised arm holding the mug */}
      <Path d="M388 428 L414 402 L428 420 L466 368 L496 336 Q508 352 500 372 Q482 412 426 467 Q404 452 388 428 Z" fill={SKIN} {...outline} />
      <Path d="M392 430 Q408 448 426 463 Q446 444 462 424 Q440 440 424 440 Q412 436 404 420 Z" fill={SHADE} />
      <Path d="M444 318 H456 Q468 318 468 341 Q468 364 444 362" fill="none" stroke={INK} strokeWidth="9" />
      <Path d="M401 308 H446 V360 Q446 376 430 376 H420 Q401 374 401 352 Z" fill={INK} />
      <Path d="M409 350 Q410 364 420 368" fill="none" stroke={SKIN} strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M466 368 Q450 362 454 352 Q446 346 453 338 Q446 330 455 324 Q458 314 470 316 L488 316 Q502 322 502 344 Q500 358 484 366 Z" fill={SKIN} {...outline} />
      <Path d="M454 338 Q466 334 478 340 M455 352 Q466 348 477 352 M456 324 Q468 322 480 328" fill="none" {...outline} strokeWidth="2.5" />

      {/* Resting arm and mouse */}
      <Path d="M99 526 Q98 494 132 492 Q168 494 168 526 Q160 546 134 546 Q106 546 99 526 Z" fill={INK} />
      <Path d="M160 416 L206 428 Q196 454 176 474 L166 492 Q172 510 166 514 Q158 512 152 496 Q154 516 146 518 Q138 514 137 496 Q136 516 128 516 Q120 510 124 492 Q116 510 109 506 Q104 498 114 482 Q124 470 136 470 Q140 440 160 416 Z" fill={SKIN} {...outline} />
      <Path d="M202 430 Q192 454 172 472 Q170 456 184 440 Z" fill={SHADE} />

      {/* Shirt */}
      <Path d="M212 338 Q240 322 272 320 Q294 352 316 320 Q352 322 380 338 Q398 368 415 403 L382 436 L362 406 L362 446 L221 446 L217 402 L207 429 L161 417 Q184 364 212 338 Z" fill={SHIRT} {...outline} />
      <Path d="M221 446 L219 404 Q240 428 290 422 Q340 426 361 404 V446 Z" fill={SHIRT_DARK} />
      <Path d="M217 402 L214 374 M362 406 L364 374" fill="none" {...outline} />

      {/* Head */}
      <Path d="M250 226 Q236 218 236 238 Q238 260 254 258 M330 226 Q346 216 346 238 Q344 260 328 258" fill={SKIN} {...outline} />
      <Path d="M250 190 H332 Q336 244 322 270 Q308 296 292 296 Q274 296 260 270 Q246 240 250 190 Z" fill={SKIN} {...outline} />
      <Path d="M251 206 Q250 246 262 270 Q274 294 292 294 Q272 272 268 240 Q266 220 268 200 Z" fill={SHADE} />
      <Path d="M249 230 L238 186 Q246 160 280 154 L286 143 L292 152 L298 146 Q322 158 339 180 L334 230 Q328 214 324 196 Q306 204 290 192 Q274 206 258 200 Z" fill={INK} strokeLinejoin="round" />
      <Path d="M264 219 Q272 211 281 217 M302 217 Q311 211 319 219" fill="none" {...outline} strokeWidth="4" />
      <Ellipse cx="274" cy="232" rx="3" ry="4.5" fill={INK} />
      <Ellipse cx="310" cy="232" rx="3" ry="4.5" fill={INK} />
      <Path d="M293 230 Q302 250 290 252" fill="none" {...outline} strokeWidth="2.5" />
      <Path d="M277 264 Q294 272 310 262 Q306 282 292 282 Q281 280 277 264 Z" fill={SKIN} {...outline} strokeWidth="2.5" />

      {/* Plants */}
      <G fill={LEAF} stroke="#F7F0EA" strokeWidth="1.5">
        <Path d={LEAVES} transform="translate(202 572)" />
        <Path d={LEAVES} transform="translate(392 572) scale(-1 1)" />
      </G>

      {/* Laptop with the Mireva mark */}
      <Path d="M205 443 Q205 440 209 440 L380 435 Q384 435 384 439 L379 572 H214 Z" fill={INK} />
      <Rect x="240" y="553" width="96" height="2" rx="1" fill="#CDBFB4" />
      <G fill={SKIN} transform="translate(280 474)">
        <Path d="M0 8 L14 0 L28 8 V40 L25 42 L22.500 40 V7 H17 V46 L14 48 L11 46 V7 H5.500 V40 L3 42 L0 40 Z" />
      </G>
    </Svg>
  );
}
