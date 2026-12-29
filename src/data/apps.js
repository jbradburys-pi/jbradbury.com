/**
 * Single source of truth for the apps shown on jbradbury.com.
 * Add, edit, or reorder entries here and push to GitHub to update the site.
 *
 * Fields:
 *   - name: App title
 *   - category: 'Arcade & Physics' | 'Watercolour & Winter' | 'AI & Creative Tools'
 *   - status: 'Published' | 'Prototype' | 'In Progress' | 'Archived'
 *   - tags: Short array of keyword strings
 *   - description: Short summary shown on spotlight and catalog cards
 *   - link: Live AI Studio link or GitHub repository URL (leave '' until ready)
 */

export const apps = [
  // --- Published Games ---
  {
    name: "Orbital Tow — Vector Thrust",
    category: "Arcade & Physics",
    status: "Published",
    tags: ["Vector", "Xbox Controller", "Twin-Stick"],
    description: "Twin-stick vector thrust cavern rescue game with an independent 360-degree always-firing turret, Xbox controller support, and 5 hostile sectors.",
    link: "https://orbital-tow-vector-thrust.ai.studio",
  },
  {
    name: "Frostpine Dash",
    category: "Arcade & Physics",
    status: "Published",
    tags: ["16-bit", "Platformer", "Winter"],
    description: "A crisp 16-bit winter arcade momentum platformer starring a blue supersonic hedgehog in a crimson Santa hat across three snowy zones.",
    link: "https://frostpine-dash.ai.studio",
  },

  // --- Watercolour & Winter Games ---
  {
    name: "The Frostspire Bell",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Pi 5", "Xbox Controller"],
    description: "A watercolour Christmas winter adventure game with Xbox One controller support for Raspberry Pi 5.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Winter Air",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Voxel Space", "Flight"],
    description: "A serene British watercolor storybook Voxel Space flight game soaring over snowy hills, glowing cottages, and starlit valleys.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Snowfall Skirmish",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "2D", "Cozy"],
    description: "A cozy watercolor storybook 2D snowball fight game with snow fort cover, trajectory aiming, animated kids, and a playful dog.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Winter Drift 2",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Sandbox", "Diorama"],
    description: "A cozy, ambient lineless watercolor winter diorama sandbox where tiny autonomous figures wander, leave desire paths, and build snowmen, igloos, snowballs, and campfires.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "First Frost",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Tactical", "Snowball"],
    description: "A tactical, atmospheric watercolor snowball skirmish set in a quiet walled estate garden.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Sleigh Run: Frostbite Eve",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Platformer", "Pi 5", "Xbox Controller"],
    description: "A festive Christmas action-platformer built for Raspberry Pi 5 and Xbox One controllers featuring Santa and reindeer flying across snowy rooftops through storms, barriers, evil snowmen, frozen goblins, and boss battles.",
    link: "https://github.com/jbradburys-pi",
  },

  // --- Arcade, Physics & Pi 5 Games ---
  {
    name: "Jetpack Lemmings: Supply Drop",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Pixel Art", "Puzzle-Action", "Xbox Controller"],
    description: "High-DPI pixel-art 2D puzzle-action game inspired by Lemmings where you fly a tiny jetpack lemming to drop role crates for miniature walkers. Built for Xbox One controller and keyboard at 60 FPS.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "First Stage",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Physics", "Space", "Landing"],
    description: "Pilot a reusable orbital booster back to Earth through shifting winds onto a pitching autonomous ocean drone ship.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Ironwork RX",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Rallycross", "Xbox Controller", "Single-File HTML"],
    description: "Skill-heavy weathered motorsport rallycross drift-and-jump track racer with analog Xbox One gamepad support, fixed-timestep slip-angle physics, Z-axis jumps, and procedural Web Audio.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "TETHER — Raspberry Pi 5 Xbox One Salvage Game",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Python", "pygame-ce", "Pi 5"],
    description: "A native Python + pygame-ce twin-stick orbital salvage game built for an Xbox One controller on Raspberry Pi 5 Desktop, complete with live controller diagnostics, source browser, and one-click zip installer.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Pelagic Depths",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["3D", "Pi 5", "Xbox Controller"],
    description: "Smooth 3D underwater exploration and combat game optimized for Raspberry Pi 5 with native Xbox Gamepad support, procedural 3D biomes, and Web Audio sound effects.",
    link: "https://github.com/jbradburys-pi",
  },

  // --- AI & NightCafe Tools ---
  {
    name: "NightCafe Daily Challenge Puller",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["NightCafe", "Daily Challenge"],
    description: "Pull down the latest official NightCafe daily challenge URL, live entry countdowns, criteria, and recent challenge links.",
    link: "https://aistudio.google.com/apps/27975e25-eb16-4b97-b8be-a25bc5468ead?showPreview=true&showAssistant=true&appParams=current-challenge",
  },
  {
    name: "PersonaVault",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini", "Workspace"],
    description: "A stateless, domain-isolated AI persona workspace powered by Gemini.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "Prompt Diff Lab",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Z-Image-Turbo", "Nano Banana", "Prompts"],
    description: "Dark-studio workbench for reverse-engineering, comparing, and iteratively converging image generation prompts for Z-Image-Turbo and Nano Banana.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "PersonaClash",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini", "Multi-Persona", "Debate"],
    description: "Structured multi-persona AI debate workbench featuring Parallel Briefs, Single Cross-Rebuttal, Judge Verdict, model telemetry, and PPD cost analysis.",
    link: "https://github.com/jbradburys-pi",
  },
  {
    name: "DuelLoop",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini API", "Recursive Chat"],
    description: "An isolated two-AI recursive conversation studio powered by server-side Gemini API calls.",
    link: "https://github.com/jbradburys-pi",
  },
];
