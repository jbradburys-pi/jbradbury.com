/**
 * Single source of truth for the apps shown on jbradbury.com.
 * Add, edit, or reorder entries here and push to GitHub to update the site.
 *
 * Fields:
 *   - name: App title
 *   - category: 'Arcade & Physics' | 'Watercolour & Winter' | 'AI & Creative Tools'
 *   - status: 'Published' | 'Prototype' | 'Tool' | 'In Progress' | 'Archived'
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
  {
    name: "Skirmish Space Arcade",
    category: "Arcade & Physics",
    status: "Published",
    tags: ["HTML5", "2D", "Vector Thrust", "Dogfights"],
    description: "A sleek HTML5 2D vector-thrust space combat game featuring intense dogfights, distinct enemy archetypes, and smooth arcade action.",
    link: "https://skirmish-space-arcade.ai.studio",
  },
  {
    name: "SKIRMISH: Cavern Thrust",
    category: "Arcade & Physics",
    status: "Published",
    tags: ["Vector-Pixel", "Level Editor", "Gamepad", "Touch"],
    description: "A retro vector-pixel Thrust cavern arcade game with 10+ levels, custom level editor, virtual coin continues, save/resume, 3-initial leaderboard, and touch/gamepad/keyboard controls.",
    link: "https://skirmish-cavern-thrust.ai.studio",
  },

  // --- Watercolour & Winter Games ---
  {
    name: "The Frostspire Bell",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Pi 5", "Xbox Controller"],
    description: "A watercolour Christmas winter adventure game with Xbox One controller support for Raspberry Pi 5.",
    link: "https://aistudio.google.com/apps/09fd0e75-4ccb-45e4-8dcd-6115dffd4bbf?showPreview=true&showAssistant=true",
  },
  {
    name: "Winter Air",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Voxel Space", "Flight"],
    description: "A serene British watercolor storybook Voxel Space flight game soaring over snowy hills, glowing cottages, and starlit valleys.",
    link: "https://aistudio.google.com/apps/f94f150f-0a21-4f83-909f-687e4f40c5ed?showPreview=true&showAssistant=true",
  },
  {
    name: "Snowfall Skirmish",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "2D", "Cozy"],
    description: "A cozy watercolor storybook 2D snowball fight game with snow fort cover, trajectory aiming, animated kids, and a playful dog.",
    link: "https://aistudio.google.com/apps/6de044aa-f759-4be0-805e-43fd2b4ed9ff?showPreview=true&showAssistant=true",
  },
  {
    name: "Winter Drift 2",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Sandbox", "Diorama"],
    description: "A cozy, ambient lineless watercolor winter diorama sandbox where tiny autonomous figures wander, leave desire paths, and build snowmen, igloos, snowballs, and campfires.",
    link: "https://aistudio.google.com/apps/b0a31593-672c-4016-8cb5-a73a6cf9d2e4?showPreview=true&showAssistant=true",
  },
  {
    name: "First Frost",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Watercolour", "Tactical", "Snowball"],
    description: "A tactical, atmospheric watercolor snowball skirmish set in a quiet walled estate garden.",
    link: "https://aistudio.google.com/apps/caed77a6-7a97-4692-a118-f164b142874c?showPreview=true&showAssistant=true",
  },
  {
    name: "Sleigh Run: Frostbite Eve",
    category: "Watercolour & Winter",
    status: "Prototype",
    tags: ["Platformer", "Pi 5", "Xbox Controller"],
    description: "A festive Christmas action-platformer built for Raspberry Pi 5 and Xbox One controllers featuring Santa and reindeer flying across snowy rooftops through storms, barriers, evil snowmen, frozen goblins, and boss battles.",
    link: "https://aistudio.google.com/apps/a1d0b3a1-1c1d-44c1-88ff-7d1ada7c5ae5?showPreview=true&showAssistant=true",
  },

  // --- Arcade, Physics & Pi 5 Games ---
  {
    name: "Jetpack Lemmings: Supply Drop",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Pixel Art", "Puzzle-Action", "Xbox Controller"],
    description: "High-DPI 2D puzzle-action game where you fly a tiny jetpack lemming to drop role crates for miniature walkers. Built for Xbox One controller and keyboard play at 60 FPS.",
    link: "https://aistudio.google.com/apps/7938e4a4-0da8-48c9-92e1-74a2d52a8446?showPreview=true&showAssistant=true",
  },
  {
    name: "First Stage",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Physics", "Space", "Landing"],
    description: "Pilot a reusable orbital booster back to Earth through shifting winds onto a pitching autonomous ocean drone ship.",
    link: "https://aistudio.google.com/apps/4df1fba3-8595-40af-a1e4-ace1aa3d6474?showPreview=true&showAssistant=true",
  },
  {
    name: "Ironwork RX",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Rallycross", "Xbox Controller", "Single-File HTML"],
    description: "Skill-heavy weathered motorsport rallycross drift-and-jump track racer with analog Xbox One gamepad support, fixed-timestep slip-angle physics, Z-axis jumps, and procedural Web Audio built in a single self-contained HTML file.",
    link: "https://aistudio.google.com/apps/9763ea2e-67df-4041-b184-f53bae6813d9?showPreview=true&showAssistant=true",
  },
  {
    name: "TETHER — Raspberry Pi 5 Xbox One Salvage Game",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["Python", "pygame-ce", "Pi 5"],
    description: "A native Python + pygame-ce twin-stick orbital salvage game built for an Xbox One controller on Raspberry Pi 5 Desktop, complete with live controller diagnostics, source browser, and one-click zip installer.",
    link: "https://aistudio.google.com/apps/1a10f66a-2f9a-4a5f-86b6-839f2be60bf1?showPreview=true&showAssistant=true",
  },
  {
    name: "Pelagic Depths",
    category: "Arcade & Physics",
    status: "Prototype",
    tags: ["3D", "Pi 5", "Xbox Controller"],
    description: "Smooth 3D underwater exploration and combat game optimized for Raspberry Pi 5 with native Xbox Gamepad support, procedural 3D biomes, and Web Audio sound effects.",
    link: "https://aistudio.google.com/apps/6789fc7f-2c33-4ca8-b274-b4e48e0b2a2e?showPreview=true&showAssistant=true",
  },

  // --- AI, Creative & Site Tools ---
  {
    name: "jbradbury.com",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["GitHub Pages", "Portfolio", "Downloads"],
    description: "Published applications, direct downloads, release notes, and documentation from J. Bradbury, ready for instant GitHub Pages hosting.",
    link: "https://www.jbradbury.com/",
  },
  {
    name: "DiffLens",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Image Diff", "AI Analysis", "CamelCase"],
    description: "Compare two similar images side by side with AI difference analysis covering subjects, placement, lighting, and style, plus character-capped sentence and CamelCase compression.",
    link: "",
  },
  {
    name: "NightCafe Daily Challenge Puller",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["NightCafe", "Daily Challenge"],
    description: "Pull down the latest official NightCafe daily challenge URL, live entry countdowns, criteria, and recent challenge links.",
    link: "https://aistudio.google.com/apps/27975e25-eb16-4b97-b8be-a25bc5468ead?showPreview=true&showAssistant=true",
  },
  {
    name: "PersonaVault",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini", "Workspace"],
    description: "A stateless, domain-isolated AI persona workspace powered by Gemini.",
    link: "https://aistudio.google.com/apps/06defe30-df2f-4414-a9ef-f7bc6d2aca7c?showPreview=true&showAssistant=true",
  },
  {
    name: "Prompt Diff Lab",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Z-Image-Turbo", "Nano Banana", "Prompts"],
    description: "Dark-studio workbench for reverse-engineering, comparing, and iteratively converging image generation prompts for Z-Image-Turbo and Nano Banana.",
    link: "https://aistudio.google.com/apps/e2267394-081c-4ffc-b32e-3e6741caf651?showPreview=true&showAssistant=true",
  },
  {
    name: "PersonaClash",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini", "Multi-Persona", "Debate"],
    description: "Structured multi-persona AI debate workbench: Parallel Briefs, Single Cross-Rebuttal, and Speaker of the House Judge Verdict with dynamic persona building, model telemetry, and PPD cost analysis.",
    link: "https://aistudio.google.com/apps/3d53af18-65d9-4f24-8632-ef3dfb7b3756?showPreview=true&showAssistant=true",
  },
  {
    name: "DuelLoop",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Gemini API", "Recursive Chat"],
    description: "An isolated two-AI recursive conversation studio powered by server-side Gemini API calls.",
    link: "https://aistudio.google.com/apps/f8a4e08e-8e88-4201-bd35-db8c0edce491?showPreview=true&showAssistant=true",
  },
  {
    name: "TriView 270",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Street View", "Panorama", "Maps"],
    description: "Seamless 3-panel 270° panoramic Google Street View rig synchronized with an interactive Street View coverage map.",
    link: "https://aistudio.google.com/apps/b73ff375-92d3-4eab-8d67-23566acfa310?showPreview=true&showAssistant=true",
  },
  {
    name: "CardForge AI",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["SVG", "Canvas", "Gemini & Gemma"],
    description: "Free AI-powered greeting and trading card creator generating crisp SVG vector and procedural canvas artwork with text-only Gemini and Gemma models.",
    link: "https://aistudio.google.com/apps/3738ddab-6e4a-4b8f-83e9-558b12ba3c61?showPreview=true&showAssistant=true",
  },
  {
    name: "LineForge Studio",
    category: "AI & Creative Tools",
    status: "Tool",
    tags: ["Line Art", "SVG", "Browser"],
    description: "Convert photos into crisp line art, pencil sketches, and scalable SVG vectors locally in your browser.",
    link: "https://aistudio.google.com/apps/757976f9-063a-41f5-b00c-500a5960490d?showPreview=true&showAssistant=true",
  },
];
