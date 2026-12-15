import { Filter, GlProgram, Matrix, Sprite, UniformGroup, type FilterSystem, type RenderSurface, type Texture } from "pixi.js";
import type { SeasonId, WeatherKind } from "./types";

const VERTEX_SRC = `
in vec2 aPosition;
out vec2 vTextureCoord;
out vec2 vMaskUv;

uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;
uniform mat3 uFilterMatrix;

vec4 filterVertexPosition(void) {
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
}

vec2 filterTextureCoord(void) {
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
}

void main(void) {
    gl_Position = filterVertexPosition();
    vec2 uv = filterTextureCoord();
    vTextureCoord = uv;
    vMaskUv = (uFilterMatrix * vec3(uv, 1.0)).xy;
}
`;

const FRAGMENT_SRC = `
in vec2 vTextureCoord;
in vec2 vMaskUv;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform sampler2D uMaskTexture;

uniform vec4 uInputClamp;
uniform vec2 uResolution;
uniform vec2 uMaskScale;
uniform float uTime;
uniform float uGust;
uniform float uWeatherBoost;
uniform float uSeason;
uniform float uMotionScale;

void main(void) {
    // Snap mask lookup to exact 640x360 virtual pixel centers
    vec2 virtPx = floor(vMaskUv * uResolution);
    vec2 maskUv = clamp((virtPx + 0.5) / uResolution, vec2(0.0), vec2(1.0));
    vec3 m = texture(uMaskTexture, maskUv).rgb;

    // Fast path: static architecture, timber walls, roof tiles & ground stay bit-exact!
    if (m.r + m.g + m.b < 0.015) {
        finalColor = texture(uTexture, vTextureCoord);
        return;
    }

    vec2 dispPx = vec2(0.0);
    float shimmer = 0.0;

    // RED CHANNEL: Foliage & Cloth Wind Sway (pines, maples, bamboo, noren, awnings, banners)
    if (m.r > 0.02) {
        float phase = virtPx.x * 0.044 + virtPx.y * 0.030;
        float gustWave = sin(uTime * 1.80 + phase) * 0.65 + sin(uTime * 3.15 + phase * 1.85) * 0.35;
        float swayAmp = m.r * (0.95 + uGust * 1.25) * uWeatherBoost * uMotionScale;
        dispPx.x += floor(gustWave * swayAmp + 0.5);

        float tipFlutter = max(0.0, m.r - 0.50) * 1.4;
        float swayY = sin(uTime * 2.55 + phase * 1.35) * tipFlutter * (0.40 + uGust * 0.70) * uMotionScale;
        dispPx.y += floor(swayY + 0.5);
    }

    // GREEN CHANNEL: Ocean Surf, Shoreline Foam Crawl & Koi Pond Water
    if (m.g > 0.02) {
        if (m.g > 0.78) {
            // Shoreline foam edge & breaking surf crests (crisp 1px crawl in/out)
            float crawl = sin(uTime * 1.55 - virtPx.x * 0.036 - virtPx.y * 0.044) * uMotionScale;
            dispPx.x += floor(crawl * 1.15 + 0.5);
            dispPx.y += floor(crawl * 0.80 + 0.5);
            shimmer += 0.085 * smoothstep(0.42, 0.96, crawl);
        } else {
            // Open turquoise coastal water & Bamboo Hill koi pond: organic dual-frequency wave shimmer (zero banding!)
            float jitter = sin(virtPx.x * 0.047 + virtPx.y * 0.039) * 2.4 + cos(virtPx.x * 0.083 - virtPx.y * 0.051) * 1.5;
            float waveA = sin(uTime * 1.72 + virtPx.y * 0.19 + virtPx.x * 0.041 + jitter * 0.45);
            float waveB = sin(uTime * 1.18 - virtPx.y * 0.13 + virtPx.x * 0.073 - jitter * 0.35);
            float wave = (waveA * 0.62 + waveB * 0.38) * uMotionScale;
            dispPx.x += floor(wave * 1.05 + 0.5);

            // Broken organic sunlit sparkle pockets (dual-frequency interference + pixel hash)
            float swell1 = sin(virtPx.y * 0.22 + virtPx.x * 0.065 - uTime * 1.38 + jitter);
            float swell2 = sin(virtPx.y * 0.31 - virtPx.x * 0.089 + uTime * 0.96 - jitter * 0.7);
            float interference = swell1 * 0.55 + swell2 * 0.45;
            float cellHash = fract(sin(dot(floor(virtPx / vec2(3.0, 2.0)), vec2(12.9898, 78.233))) * 43758.5453);
            float sparkle = step(0.76, interference) * step(0.42, fract(cellHash + floor(uTime * 3.5) * 0.17));
            shimmer += sparkle * 0.072 * uMotionScale;
        }
    }

    // BLUE CHANNEL: Moored Boat Tidal Bob (0.02..0.50) & Hanging Paper Lantern Swing (>0.50)
    if (m.b > 0.02) {
        if (m.b <= 0.50) {
            // Moored wooden rowboat: crisp 1px vertical tide bobbing
            float boatPhase = floor(virtPx.x / 96.0) * 1.7;
            float bob = sin(uTime * 2.05 + boatPhase) * uMotionScale;
            dispPx.y += floor(bob * 1.22 + 0.5);
        } else {
            // Hanging paper lantern: crisp 1px horizontal pendulum swing, cord-anchored at top
            float lw = clamp((m.b - 0.54) / 0.46, 0.0, 1.0);
            float lantId = floor(virtPx.x / 18.0) * 1.43 + floor(virtPx.y / 28.0) * 2.17;
            float swing = sin(uTime * 2.25 + lantId + uGust * 0.85) * uMotionScale;
            dispPx.x += floor(swing * lw * (1.05 + uGust * 0.65) + 0.5);
        }
    }

    // Convert integer virtual-pixel offset into exact input-texture UV offset
    vec2 safeScale = max(abs(uMaskScale), vec2(0.0001));
    vec2 deltaUv = (dispPx / uResolution) / safeScale;
    vec2 sampleUv = clamp(vTextureCoord - deltaUv, uInputClamp.xy, uInputClamp.zw);
    vec4 col = texture(uTexture, sampleUv);

    if (shimmer > 0.0 && col.a > 0.5) {
        col.rgb = min(vec3(1.0), col.rgb + vec3(shimmer * 0.82, shimmer * 0.95, shimmer));
    }

    // 4-SEASON GPU WORLD TRANSFORMATION (strictly inside foliage R & water G masks -> StaticBox stays 0px!)
    if (col.a > 0.5) {
        // Foliage seasonal palette transformation (gated to organic leaf/pine hues so cloth noren/awnings stay crisp!)
        if (m.r > 0.02) {
            float isGreen = smoothstep(-0.02, 0.08, col.g - max(col.r * 0.88, col.b * 0.96));
            float isWarmLeaf = smoothstep(0.08, 0.22, col.r - col.b) * smoothstep(-0.02, 0.10, col.g - col.b) * (1.0 - smoothstep(0.62, 0.86, col.b));
            float isFoliage = clamp(max(isGreen, isWarmLeaf * 0.82), 0.0, 1.0);
            if (isFoliage > 0.04) {
                float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));
                float crown = smoothstep(0.16, 0.74, m.r) * smoothstep(0.22, 0.56, lum);
                if (uSeason < 0.5) {
                    // SPRING (0): Soft cherry-blossom pink highlights blooming on upper foliage crowns + fresh spring lift
                    vec3 sakura = vec3(0.99, 0.72, 0.83);
                    col.rgb = mix(col.rgb, sakura, crown * isFoliage * 0.54);
                    col.rgb = min(vec3(1.0), col.rgb + vec3(0.015, 0.025, 0.018) * isGreen);
                } else if (uSeason < 1.5) {
                    // SUMMER (1): Rich saturated coastal emerald foliage & sunlit canopies
                    vec3 emerald = vec3(col.r * 0.85, min(1.0, col.g * 1.14 + 0.02), col.b * 0.85);
                    col.rgb = mix(col.rgb, emerald, isFoliage * 0.76);
                } else if (uSeason < 2.5) {
                    // FALL (2): Deep warm persimmon / amber / crimson Kamakura maple grading
                    vec3 amberLeaf = vec3(min(1.0, lum * 1.54 + 0.11), lum * 0.76 + 0.03, lum * 0.30);
                    vec3 crimsonCrown = vec3(min(1.0, lum * 1.48 + 0.14), lum * 0.52 + 0.02, lum * 0.26);
                    vec3 fallTarget = mix(amberLeaf, crimsonCrown, crown * 0.62);
                    col.rgb = mix(col.rgb, fallTarget, isFoliage * (0.66 + crown * 0.22));
                } else {
                    // WINTER (3): Cool winter cedar pine & crisp frost-dusted snow canopy crowns
                    vec3 coolPine = col.rgb * vec3(0.76, 0.88, 1.08);
                    col.rgb = mix(col.rgb, coolPine, isFoliage * 0.68);
                    float snowCap = smoothstep(0.14, 0.66, m.r) * smoothstep(0.20, 0.52, lum);
                    vec3 frost = vec3(0.91, 0.96, 1.00);
                    col.rgb = mix(col.rgb, frost, snowCap * isFoliage * 0.74);
                }
            }
        }

        // Ocean surf & koi pond seasonal reflection tint
        if (m.g > 0.02) {
            if (uSeason < 0.5) {
                // SPRING (0): Fresh spring jade coastal water
                col.rgb = min(vec3(1.0), col.rgb * vec3(0.95, 1.05, 1.02));
            } else if (uSeason < 1.5) {
                // SUMMER (1): Bright sunlit turquoise Shonan bay
                col.rgb = min(vec3(1.0), col.rgb * vec3(0.93, 1.08, 1.12) + vec3(0.0, 0.025, 0.035));
            } else if (uSeason < 2.5) {
                // FALL (2): Golden copper coastal reflection tint
                col.rgb = mix(col.rgb, min(vec3(1.0), col.rgb * vec3(1.12, 0.99, 0.86) + vec3(0.035, 0.015, 0.0)), 0.58);
            } else {
                // WINTER (3): Cool slate-teal winter sea
                col.rgb = mix(col.rgb, min(vec3(1.0), col.rgb * vec3(0.76, 0.86, 1.08) + vec3(0.0, 0.01, 0.04)), 0.72);
            }
        }
    }

    finalColor = col;
}
`;

/**
 * Shared Coastal Wind Gust Envelope (0..1):
 * Gentle ambient coastal breeze punctuated by periodic 4.5-6.0s Kamakura sea gusts.
 * Consumed by LivingWorldFilter, AmbientEffects (petal drift), and StudioAudio (wind rustle).
 */
export function computeWindGust(elapsedSec: number, weather: WeatherKind): number {
  // Periodic smooth gust envelope peaking every ~5.2s with organic secondary modulation
  const primary = Math.pow(Math.max(0, Math.sin(elapsedSec * 0.62) * 0.5 + 0.5), 3.0);
  const secondary = Math.pow(Math.max(0, Math.sin(elapsedSec * 1.17 + 1.4) * 0.5 + 0.5), 2.5);
  const base = weather === "rain" ? 0.38 : weather === "breeze" ? 0.24 : 0.12;
  const gust = base + primary * 0.56 + secondary * 0.24;
  return Math.max(0, Math.min(1, gust));
}

export function weatherBoostFor(weather: WeatherKind): number {
  if (weather === "rain") return 1.42;
  if (weather === "breeze") return 1.18;
  return 0.92;
}

export function seasonIndexFor(season: SeasonId): number {
  if (season === "summer") return 1;
  if (season === "fall") return 2;
  if (season === "winter") return 3;
  return 0;
}

/**
 * Custom PixiJS 8 GLSL Filter that animates foliage, cloth, ocean surf, koi pond water,
 * moored boats, and hanging lanterns on exact whole 640x360 virtual pixels, plus 4-season
 * foliage & water color transformations while keeping static architecture bit-exact!
 */
export class LivingWorldFilter extends Filter {
  private readonly maskSprite: Sprite;
  private readonly filterUniforms: UniformGroup;

  constructor(maskSprite: Sprite, width = 640, height = 360) {
    const filterUniforms = new UniformGroup({
      uFilterMatrix: { value: new Matrix(), type: "mat3x3<f32>" },
      uResolution: { value: new Float32Array([width, height]), type: "vec2<f32>" },
      uMaskScale: { value: new Float32Array([1, 1]), type: "vec2<f32>" },
      uTime: { value: 0, type: "f32" },
      uGust: { value: 0.25, type: "f32" },
      uWeatherBoost: { value: 1.15, type: "f32" },
      uSeason: { value: 0, type: "f32" },
      uMotionScale: { value: 1.0, type: "f32" },
    });

    const glProgram = GlProgram.from({
      vertex: VERTEX_SRC,
      fragment: FRAGMENT_SRC,
      name: "kamakura-living-world-filter",
    });

    const maskSource = maskSprite.texture.source;
    maskSource.scaleMode = "nearest";

    super({
      glProgram,
      padding: 4,
      antialias: "off",
      resolution: 1,
      resources: {
        filterUniforms,
        uMaskTexture: maskSource,
        uMaskSampler: maskSource.style,
      },
    });

    this.maskSprite = maskSprite;
    this.maskSprite.renderable = false;
    this.filterUniforms = filterUniforms;
  }

  setAnimationState(elapsedSec: number, gust: number, weather: WeatherKind, season: SeasonId = "spring", motionScale = 1.0): void {
    const u = this.filterUniforms.uniforms;
    u.uTime = elapsedSec;
    u.uGust = gust;
    u.uWeatherBoost = weatherBoostFor(weather);
    u.uSeason = seasonIndexFor(season);
    u.uMotionScale = Math.max(0.05, Math.min(1.0, motionScale));
  }

  override apply(filterManager: FilterSystem, input: Texture, output: RenderSurface, clearMode: boolean): void {
    const u = this.filterUniforms.uniforms;
    const mat = u.uFilterMatrix as Matrix;
    filterManager.calculateSpriteMatrix(mat, this.maskSprite);
    const scaleArr = u.uMaskScale as Float32Array;
    scaleArr[0] = mat.a || 1;
    scaleArr[1] = mat.d || 1;
    this.resources.uMaskTexture = this.maskSprite.texture.source;
    filterManager.applyFilter(this, input, output, clearMode);
  }
}
