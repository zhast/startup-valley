/* eslint-disable @typescript-eslint/no-explicit-any */
import type { SceneId } from "../../engine/types";

export interface PierJamModifier {
  id: string;
  icon: string;
  label: string;
  title: string;
  topicId: string;
  typeId: string;
  shellId: string;
  stickerId: string;
  pitch: string;
}

export const PIER_JAM_MODIFIERS: PierJamModifier[] = [
  {
    id: "surf_cat",
    icon: "🏄",
    label: "One-Button Surfing Cat",
    title: "Mikan Wave Dash DX",
    topicId: "fitness",
    typeId: "software",
    shellId: "enoden",
    stickerId: "fps60",
    pitch: "Mikan carves glowing Enoshima barrels on a cedar surfboard in one snappy button!",
  },
  {
    id: "zero_g_ramen",
    icon: "🍜",
    label: "Zero-Gravity Ramen Express",
    title: "Enoden Noodle Orbit",
    topicId: "cooking",
    typeId: "template_pack",
    shellId: "sunset",
    stickerId: "cozy",
    pitch: "Slide steaming Kamakura ramen bowls down a floating train car before the next station bell!",
  },
  {
    id: "shrine_rhythm",
    icon: "🏮",
    label: "Midnight Shrine Rhythm Boss",
    title: "Torii Beat 48",
    topicId: "dating",
    typeId: "course",
    shellId: "sakura",
    stickerId: "ost",
    pitch: "Parry glowing lantern beats beneath Bamboo Hill Shrine to Ren's 16-bit FM bassline!",
  },
];

export interface RegionalGiftDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  lovedBy: string[];
  lovedQuotes: Record<string, string>;
  likedQuote: string;
}

export const REGIONAL_GIFTS: RegionalGiftDef[] = [
  {
    id: "uji_matcha",
    icon: "🍵",
    name: "First-Flush Uji Matcha",
    desc: "Ceremonial spring tea leaves whisked to a velvet coastal crema.",
    lovedBy: ["haru", "mira"],
    lovedQuotes: {
      haru: "First-flush Uji?! Oh, listen to that aroma—let me warm the bamboo whisk right now! Best gift in Kamakura!",
      mira: "You remembered my favorite ceremonial Uji matcha! One cup of this and I can sketch three new dungeons before lunch!",
    },
    likedQuote: "Ooh, fresh Kamakura Uji matcha! Nothing beats a warm cup by the ocean breeze—thank you!",
  },
  {
    id: "famicom_cart",
    icon: "🕹",
    name: "Vintage Famicom Cartridge",
    desc: "Mint-label 1988 seaside adventure cart with crisp illustrated manual.",
    lovedBy: ["theo", "aoi", "mei"],
    lovedQuotes: {
      theo: "No way—a mint 1988 Famicom cart with the original map insert?! I'm dumping the sprite palette to study tonight!",
      aoi: "Whoa!! I've been hunting this exact Enoshima cart for two years! You're an absolute legend—this goes straight in my personal case!",
      mei: "Heh… okay, you actually have incredible retro taste! Let's race to see who beats the secret harbor boss first!",
    },
    likedQuote: "A classic retro Famicom cartridge! That cover art is pure 16-bit nostalgia—thanks so much!",
  },
  {
    id: "seaglass_swatch",
    icon: "🎨",
    name: "Kamakura Sea-Glass Swatch",
    desc: "Frosted jade, coral, and cobalt beach glass arranged in a cedar tray.",
    lovedBy: ["creative"],
    lovedQuotes: {
      creative: "Oh my goodness—look how the afternoon sunlight catches that frosted sea-glass jade! Our next game's palette is already glowing in my head!",
    },
    likedQuote: "These frosted Kamakura sea-glass colors are gorgeous—like holding a little piece of the bay!",
  },
  {
    id: "blank_tape",
    icon: "📼",
    name: "Retro 16-Bit Blank Tape",
    desc: "High-bias chrome cassette made for late-night FM synth demos.",
    lovedBy: ["ren", "kenji"],
    lovedQuotes: {
      ren: "High-bias chrome tape!! Wait till you hear how warm my Kamakura chiptune bassline saturates on this—I'm composing a bonus track for you!",
      kenji: "A genuine chrome demo cassette… reminds me of the golden days reviewing bedroom indies in Akihabara. Truly thoughtful—thank you.",
    },
    likedQuote: "Classic blank cassette tape! Makes me want to record the sound of the Kamakura surf—thank you!",
  },
  {
    id: "enoshima_taiyaki",
    icon: "🍡",
    name: "Warm Enoshima Taiyaki",
    desc: "Crispy golden sea-bream pastry stuffed with sweet red bean paste.",
    lovedBy: ["kaito", "mei", "haru"],
    lovedQuotes: {
      kaito: "Still piping hot from the Enoshima pier griddle?! Fuel for ten more coastal bike runs—you're the best, Captain!",
      mei: "Fresh red-bean taiyaki?! Alright, friendly rivalry officially paused for five minutes while I devour this!",
      haru: "Crisp golden taiyaki to pair with roasted hojicha—you always know how to make the veranda feel like home!",
    },
    likedQuote: "Mmm, warm crispy taiyaki straight from the pier! Sweet red bean hits the spot—thank you!",
  },
];

export type StudioDecorId =
  | "wall_posters"
  | "lantern_garland"
  | "desk_bonsai"
  | "enoden_tram"
  | "kitsune_pennant"
  | "mikan_lantern";

export interface StudioDecorDef {
  id: StudioDecorId;
  icon: string;
  name: string;
  unlockHint: string;
  desc: string;
}

export const STUDIO_DECOR_CATALOG: StudioDecorDef[] = [
  {
    id: "wall_posters",
    icon: "🖼",
    name: "Wall of Fame Mini Posters",
    unlockHint: "Ship Game #1",
    desc: "Mounts up to 3 framed pixel posters of your actual shipped games on the cedar studio wall!",
  },
  {
    id: "lantern_garland",
    icon: "🏮",
    name: "Indoor Paper Lantern Garland",
    unlockHint: "Complete Ch. 2 or earn 2+ Heart Keepsakes",
    desc: "Warm swaying festival paper lanterns draped along your studio's cedar timber beam.",
  },
  {
    id: "desk_bonsai",
    icon: "🌸",
    name: "Sakura & Sea-Glass Desk Bonsai",
    unlockHint: "Discover 3+ Kamakura Field Notes",
    desc: "Delicate blossom bonsai potted in Kamakura sea-glass ceramic perched on your counter.",
  },
  {
    id: "enoden_tram",
    icon: "🚃",
    name: "Enoden Tram & Mini Trophy",
    unlockHint: "Complete Ch. 6 or win 1+ Golden Cartridge Award",
    desc: "Iconic green-and-cream Enoden coastal tram model beside a gleaming mini golden trophy.",
  },
  {
    id: "kitsune_pennant",
    icon: "🦊",
    name: "Kitsune Friendly Rival Pennant",
    unlockHint: "Complete Ch. 2 / Ch. 7 or finish 1+ Pier Game Jam",
    desc: "Stitched crimson-and-gold Kitsune Softworks pennant pinned proudly on the studio plaster wall.",
  },
  {
    id: "mikan_lantern",
    icon: "🐈",
    name: "Hearth Tea Lantern for Mikan",
    unlockHint: "Pick up Mikan's Niboshi Treats or install Cat Cushion",
    desc: "Warm cedar-and-washi floor lantern glowing softly beside Mikan's sunny zabuton cushion.",
  },
];


export const TAKEDA_CREST_PORTRAIT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 16 16" shape-rendering="crispEdges">` +
      `<rect width="16" height="16" fill="#241b24"/>` +
      `<rect x="1" y="1" width="14" height="14" fill="#352530"/>` +
      `<rect x="2" y="2" width="12" height="12" fill="#f3e6cf"/>` +
      `<rect x="3" y="3" width="10" height="10" fill="#e6d3b3"/>` +
      `<rect x="5" y="5" width="6" height="6" fill="#9c2626"/>` +
      `<rect x="6" y="4" width="4" height="8" fill="#b83030"/>` +
      `<rect x="4" y="6" width="8" height="4" fill="#b83030"/>` +
      `<rect x="6" y="6" width="4" height="4" fill="#d94a38"/>` +
      `<rect x="7" y="6" width="2" height="4" fill="#f7d07a"/>` +
      `<rect x="6" y="7" width="4" height="2" fill="#f7d07a"/>` +
      `<rect x="7" y="7" width="2" height="2" fill="#9c2626"/>` +
    `</svg>`,
  );

export interface FieldNoteSpec {
  id: string;
  dioramaId: string;
  x: number;
  y: number;
  title: string;
  caption: string;
}

export const KAMAKURA_FIELD_NOTES: FieldNoteSpec[] = [
  // Tier 1 Seaside Studio (2)
  {
    id: "fn_studio_boat",
    dioramaId: "tier1-seaside-studio",
    x: 198,
    y: 179,
    title: "Tide-Rocked Rowboat",
    caption: "Watching the moored wooden rowboat rock gently against Kamakura's turquoise surf.",
  },
  {
    id: "fn_studio_bonsai",
    dioramaId: "tier1-seaside-studio",
    x: 598,
    y: 162,
    title: "Veranda Pine Bonsai",
    caption: "Studying the twisted coastal pine bonsai catching warm sea breeze beside the corkboard.",
  },
  // Tier 2 Studio Loft (2)
  {
    id: "fn_loft_pier",
    dioramaId: "tier2-studio-loft",
    x: 126,
    y: 92,
    title: "Cedar Pier Ripples",
    caption: "Listening to turquoise ripples echoing beneath the weathered cedar pier of the Ocean Loft.",
  },
  {
    id: "fn_loft_maple",
    dioramaId: "tier2-studio-loft",
    x: 426,
    y: 256,
    title: "Golden Autumn Maple",
    caption: "Catching amber maple leaves drifting past the open shoji doors into the sketchbooks.",
  },
  // Kamakura Coastal Lane (3)
  {
    id: "fn_town_noren",
    dioramaId: "kamakura-town",
    x: 324,
    y: 112,
    title: "Aoi's Swaying Noren",
    caption: "Browsing vintage pixel cartridge sleeves beneath Aoi's swaying crimson-and-teal noren curtain.",
  },
  {
    id: "fn_town_coffee",
    dioramaId: "kamakura-town",
    x: 176,
    y: 148,
    title: "Haru's Roast Steam",
    caption: "Catching the cozy aroma of Kamakura dark roast rising under the striped coffee awning.",
  },
  {
    id: "fn_town_pier",
    dioramaId: "kamakura-town",
    x: 186,
    y: 266,
    title: "Harbor Gulls on the Pier",
    caption: "Sketching coastal gulls wheeling past the weathered wooden pier pilings at low tide.",
  },
  // Bamboo Hill Shrine (3)
  {
    id: "fn_shrine_torii",
    dioramaId: "kamakura-shrine",
    x: 226,
    y: 126,
    title: "Golden-Hour Torii",
    caption: "Sketching the vermilion torii framing Kamakura Bay in warm afternoon sun.",
  },
  {
    id: "fn_shrine_koi",
    dioramaId: "kamakura-shrine",
    x: 438,
    y: 248,
    title: "Bridge Over Calico Koi",
    caption: "Spotting bright calico koi weaving gracefully beneath the arched cedar bridge.",
  },
  {
    id: "fn_shrine_bamboo",
    dioramaId: "kamakura-shrine",
    x: 472,
    y: 48,
    title: "Whispering Bamboo Grove",
    caption: "Listening to sea gusts swaying the high Bamboo Hill culms in steady 3/4 rhythm.",
  },
  // Enoshima Expo Pier (2)
  {
    id: "fn_expo_banner",
    dioramaId: "enoshima-expo",
    x: 358,
    y: 136,
    title: "Expo Nobori Banner",
    caption: "Sketching the fluttering teal festival banner beside the glowing Enoshima CRT booths.",
  },
  {
    id: "fn_expo_stage",
    dioramaId: "enoshima-expo",
    x: 318,
    y: 236,
    title: "Harbor Chiptune Riff",
    caption: "Catching Ren's sunset 16-bit synth hook echoing across the lantern-lit pier.",
  },
];

// ---------------------------------------------------------------------------
// Ambient 2-Beat Character-to-Character World Banter Exchanges
// ---------------------------------------------------------------------------
export interface WorldBanterPair {
  scene: SceneId;
  speakerA: string;
  speakerB: string;
  lineA: string;
  lineB: string;
}

export const WORLD_BANTER_EXCHANGES: WorldBanterPair[] = [
  // Studio (Work & Lunch)
  {
    scene: "studio",
    speakerA: "mira",
    speakerB: "theo",
    lineA: "Mina: Did that boss jump feel snappier?",
    lineB: "Theo: Cut 3ms off the input loop—silky!",
  },
  {
    scene: "studio",
    speakerA: "mira",
    speakerB: "creative",
    lineA: "Mina: Sora, that sunset palette glows!",
    lineB: "Sora: Sampled straight from Kamakura Bay!",
  },
  {
    scene: "studio",
    speakerA: "theo",
    speakerB: "creative",
    lineA: "Theo: Zero sprite tearing at 60fps!",
    lineB: "Sora: Pixel-perfect nearest neighbor!",
  },
  {
    scene: "studio",
    speakerA: "haru",
    speakerB: "ren",
    lineA: "Haru: Fresh Uji matcha, Ren?",
    lineB: "Ren: Right after I nail this bassline!",
  },
  {
    scene: "studio",
    speakerA: "haru",
    speakerB: "kaito",
    lineA: "Haru: Heavy fan mail bag today, Kaito?",
    lineB: "Kaito: Packed with Kamakura postcards!",
  },
  // Kamakura Coastal Lane
  {
    scene: "town",
    speakerA: "aoi",
    speakerB: "mei",
    lineA: "Aoi: Kitsune's new box art looks crisp!",
    lineB: "Mei: Wait till you see our next boss!",
  },
  {
    scene: "town",
    speakerA: "haru",
    speakerB: "aoi",
    lineA: "Haru: Iced hojicha for the counter, Aoi!",
    lineB: "Aoi: Lifesaver—afternoon rush is wild!",
  },
  // Bamboo Hill Shrine
  {
    scene: "shrine",
    speakerA: "kenji",
    speakerB: "ren",
    lineA: "Kenji: Quietest spot in Kamakura...",
    lineB: "Ren: Best place to hear bamboo wind!",
  },
  {
    scene: "shrine",
    speakerA: "ren",
    speakerB: "kenji",
    lineA: "Ren: Even the koi swim in 3/4 time!",
    lineB: "Kenji: Ha—don't forget to make a wish.",
  },
  // Enoshima Expo Pier
  {
    scene: "expo",
    speakerA: "mei",
    speakerB: "kenji",
    lineA: "Mei: Tried the pier CRT demos yet?",
    lineB: "Kenji: Every booth's bringing pure craft!",
  },
  {
    scene: "expo",
    speakerA: "kaito",
    speakerB: "mei",
    lineA: "Kaito: Hot taiyaki before the demo?",
    lineB: "Mei: Two red-bean—fuel for playtesting!",
  },
];

// ---------------------------------------------------------------------------
// 12 Kamakura Lane Daily Retro Dev Capsules (bite-sized pixel-art & game-dev trivia)
// ---------------------------------------------------------------------------
export interface RetroDevCapsule {
  id: string;
  era: string;
  title: string;
  note: string;
}

export const RETRO_DEV_CAPSULES: RetroDevCapsule[] = [
  {
    id: "cap_clouds_bushes",
    era: "8-Bit Craft",
    title: "Shared Cloud & Bush Tiles",
    note: "Classic 8-bit studios saved precious ROM kilobytes by drawing clouds and hillside bushes with the exact same pixel sprite—just swapping palette indices!",
  },
  {
    id: "cap_iso_2to1",
    era: "Isometric Pixel Art",
    title: "The Sacred 2:1 Pixel Staircase",
    note: "Stepping two pixels across for every one pixel down keeps isometric roofs, decks, and railings crisp without jagged aliasing at 640×360.",
  },
  {
    id: "cap_hue_shift",
    era: "Color Theory",
    title: "Hue-Shifted Shadows",
    note: "Instead of darkening colors toward muddy black, veteran pixel artists cool shadows toward indigo and warm highlights toward sunlit gold.",
  },
  {
    id: "cap_triangle_bass",
    era: "Chiptune Audio",
    title: "Triangle-Wave Bass Magic",
    note: "Early console sound chips lacked volume envelopes on the triangle channel—so composers wrote punchy staccato basslines by muting rests cleanly.",
  },
  {
    id: "cap_hitstop",
    era: "Game Feel",
    title: "Two Frames of Hit-Stop",
    note: "Pausing animation for just 30–50ms on a landing or coin grab makes even a 16-pixel sprite feel weighty, tactile, and responsive.",
  },
  {
    id: "cap_coyote_time",
    era: "Platformer Design",
    title: "Forgiving Coyote Frames",
    note: "Allowing a jump up to 80ms after stepping off a ledge makes players feel agile instead of punished by single-pixel edge misses.",
  },
  {
    id: "cap_bayer_dither",
    era: "Retro Shaders",
    title: "Checkerboard Sky Gradients",
    note: "When palettes were tiny, ordered 2×2 dithering created sunset oceans and lantern glows that blended smoothly on glowing CRT phosphors.",
  },
  {
    id: "cap_vertical_slice",
    era: "Indie Production",
    title: "Ship a Joyful Vertical Slice",
    note: "Polishing one playable minute—movement, sound, and feedback—teaches a tiny team more than ten pages of unread design docs.",
  },
  {
    id: "cap_silhouette",
    era: "Character Design",
    title: "Instant 16×16 Silhouettes",
    note: "If players can tell Mina, Theo, and Sora apart in pure black silhouette at 1× zoom, your character design already works.",
  },
  {
    id: "cap_pentatonic",
    era: "Cozy Composition",
    title: "D-Major Pentatonic Calm",
    note: "Five-note pentatonic scales avoid harsh half-step dissonance, letting procedural ocean chords loop warmly for hours without ear fatigue.",
  },
  {
    id: "cap_box_spine",
    era: "Collector Editions",
    title: "Famicom Box Spine Rhythm",
    note: "Iconic Japanese cartridge boxes paired bold color-coded spines with crisp pixel vignettes so every shelf told a story at a glance.",
  },
  {
    id: "cap_playtest_silence",
    era: "Studio Wisdom",
    title: "Watch Playtesters Quietly",
    note: "During a pier CRT demo, resist explaining the controls—every pause reveals where a visual cue can speak louder than text.",
  },
];
