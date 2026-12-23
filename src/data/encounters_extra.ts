import type { EncounterDef } from '../core/types';

/**
 * Additional regional, scheme, tournament, celestial, and high-tier encounters
 * expanding Lotus past 60 handcrafted encounters before procedural synthesis.
 */
export const EXTRA_ENCOUNTERS: readonly EncounterDef[] = [
  {
    id: 'enc_bamboo_duel_tea',
    title: 'Silent Flute in the Bamboo Sea',
    category: 'npc',
    rarity: 'spirit',
    regions: ['bamboo_sea'],
    text: 'Green stalks sway over a single stone table holding two steaming cups. A veiled sword-hermit watches without speaking, testing whether your hand trembles before a drawn edge.',
    choices: [
      { id: 'sit_calmly', label: 'Drink silently and match her breathing rhythm', attrCheck: 'spirit', successChance: 0.58, outcomes: [
        { narrative: 'She smiles beneath silk and taps your wrist—pure sword-intent slips clean into your marrow.', daoDelta: 12, qiProgressDelta: 16, items: [{ itemId: 'manual_clear_edge', qty: 1 }] },
        { narrative: 'Your gaze flickers toward her hilt. She withdraws in cold disdain.', stabilityDelta: -6, daoDelta: 3 },
      ]},
      { id: 'challenge_edge', label: 'Strike the cup to provoke a sudden duel', outcomes: [
        { narrative: 'Bamboo leaves explode into green ribbons as steel flashes across the table!', triggerCombatEnemyId: 'iron_crane_duelist' },
      ]},
    ],
  },
  {
    id: 'enc_steppe_caravan_raid',
    title: 'Burning Wagons on Golden Grass',
    category: 'moral',
    rarity: 'spirit',
    regions: ['golden_steppe'],
    text: 'Black smoke climbs above bent wheat. Golden Abacus mercenaries circle wounded horses while crimson-cloaked raiders shout from horseback for half the cargo.',
    choices: [
      { id: 'defend_wagons', label: 'Aid the caravan against the raiders', outcomes: [
        { narrative: 'The guild factor remembers debts clearly—until the next audit.', factionRep: { factionId: 'golden_abacus', delta: 15 }, karmaDelta: 12, stonesDelta: 75, triggerCombatEnemyId: 'rogue_scavenger' },
      ]},
      { id: 'loot_wreck', label: 'Wait until both bleed out, then strip the strongest crate', attrCheck: 'agility', successChance: 0.62, outcomes: [
        { narrative: 'Vultures dine richest without bruising their wings.', stonesDelta: 135, items: [{ itemId: 'spirit_stone_note', qty: 1 }], karmaDelta: -18 },
        { narrative: 'A stray arrow punches into your thigh as both sides curse your greed.', hpDelta: -32, injury: 'Arrow Grazed Thigh' },
      ]},
    ],
  },
  {
    id: 'enc_star_ruin_array',
    title: 'Half-Lit Celestial Pillar',
    category: 'trap',
    rarity: 'heaven',
    regions: ['celestial_ruin', 'obsidian_abyss'],
    text: 'Seven cracked jade pillars hum faintly around a dustless floor tile bearing a single ancient coin. One wrong breath will wake an immortal-era slaying array.',
    choices: [
      { id: 'read_geomancy', label: 'Trace the formation seam patiently', req: { minAttr: { wisdom: 13 } }, outcomes: [
        { narrative: 'You disarm three dead links and pry an intact sovereign crystal loose.', items: [{ itemId: 'ancient_seal_fragment', qty: 1, unidentified: true }, { itemId: 'soul_jade', qty: 1 }], daoDelta: 22 },
      ]},
      { id: 'brute_force', label: 'Smash the center tile and flee the flash', outcomes: [
        { narrative: 'The ancient pillar awakens with unforgiving thunder!', triggerCombatEnemyId: 'formation_archon' },
      ]},
    ],
  },
  {
    id: 'enc_poisoned_banquet',
    title: 'Courtesy Tea of Mire Lotus',
    category: 'trap',
    rarity: 'earth',
    regions: ['sunken_jade', 'verdant_mist'],
    text: 'An affable elder invites you beneath painted awnings to discuss "shared interests" in a spirit vein. Sweet plum steam curls delicately from your cup.',
    choices: [
      { id: 'swap_cups', label: 'Switch cups mid-toast with sleight of hand', attrCheck: 'agility', successChance: 0.55, outcomes: [
        { narrative: 'His grin freezes after the first swallow. You calmly empty his sleeves as numbness claims his jaw.', stonesDelta: 160, items: [{ itemId: 'antidote_pill', qty: 1 }], karmaDelta: -8, daoDelta: 6 },
        { narrative: 'He spots the twitch immediately and kicks the table sideways!', triggerCombatEnemyId: 'mire_cultist' },
      ]},
      { id: 'drink_antidote', label: 'Pretend to sip while swallowing a detox pill', req: { itemId: 'antidote_pill' }, outcomes: [
        { narrative: 'When you fail to collapse, the schemer panics and hands over his vein map to buy peace.', removeItemId: 'antidote_pill', items: [{ itemId: 'spirit_compass_map', qty: 1 }], stonesDelta: 90, daoDelta: 8 },
      ]},
      { id: 'decline_coldly', label: 'Rise and leave without touching porcelain', outcomes: [
        { narrative: 'Paranoia is merely foresight dressed plainly.', stabilityDelta: 6 },
      ]},
    ],
  },
  {
    id: 'enc_black_market_swap',
    title: 'Lanternless Exchange Alley',
    category: 'merchant',
    rarity: 'earth',
    regions: ['golden_steppe', 'crimson_ash', 'obsidian_abyss'],
    text: 'Three masked silhouettes lean against brick arches trading forbidden items strictly without names.',
    choices: [
      { id: 'buy_blood_script', label: 'Buy stolen demonic manual (140 Stones)', req: { minStones: 140 }, outcomes: [
        { narrative: 'You slip a warm red scroll under your coat and melt into crowd noise.', stonesDelta: -140, items: [{ itemId: 'manual_blood_boil', qty: 1 }], karmaDelta: -6 },
      ]},
      { id: 'buy_escape', label: 'Buy Folded-Step Escape Talisman (85 Stones)', req: { minStones: 85 }, outcomes: [
        { narrative: 'Every veteran keeps one way out when schemes collapse.', stonesDelta: -85, items: [{ itemId: 'talisman_escape', qty: 1 }] },
      ]},
      { id: 'buy_intel_dossier', label: 'Trade for encoded regional dossier (110 Stones)', req: { minStones: 110 }, outcomes: [
        { narrative: 'Knowledge pays higher dividends than reckless steel.', stonesDelta: -110, items: [{ itemId: 'abyss_dossier', qty: 1 }], daoDelta: 6 },
      ]},
    ],
  },
  {
    id: 'enc_sect_tournament_notice',
    title: 'Grand Peak Sparring Proclamation',
    category: 'sect',
    rarity: 'earth',
    regions: ['verdant_mist', 'shattered_sword', 'golden_steppe'],
    text: 'Crimson banners announce a regional open bracket. Elders quietly wager estates on which young wolf survives the sand ring.',
    choices: [
      { id: 'enter_ring', label: 'Step onto the stone dais immediately', outcomes: [
        { narrative: 'Cheers swell as a proud blade disciple drops opposite you.', fameDelta: 6, triggerCombatEnemyId: 'iron_crane_duelist' },
      ]},
      { id: 'place_side_bet', label: 'Wager 50 stones on the ruthless dark-horse', req: { minStones: 50 }, attrCheck: 'wisdom', successChance: 0.56, outcomes: [
        { narrative: 'The underdog breaks his rival’s ribs with venom dust—your purse doubles quietly.', stonesDelta: 100, daoDelta: 4 },
        { narrative: 'The favored prodigy crushes him in three breaths. Your coin vanishes.', stonesDelta: -50, stabilityDelta: -4 },
      ]},
    ],
  },
  {
    id: 'enc_cursed_bone_flute',
    title: 'Weeping Reed Mound',
    category: 'inheritance',
    rarity: 'earth',
    regions: ['bamboo_sea', 'sunken_jade'],
    text: 'Dry bone-notes drift out of hollow mud. A pale flute rests on a mound surrounded by dozens of motionless sparrows.',
    choices: [
      { id: 'claim_flute', label: 'Wrap the flute in oiled cloth and claim it', outcomes: [
        { narrative: 'Its resonance chills your palm—wild beasts hesitate to bare teeth near you.', items: [{ itemId: 'beast_bone_flute', qty: 1 }], soulDelta: -10, daoDelta: 6 },
      ]},
      { id: 'shatter_mound', label: 'Smash the flute to harvest lingering soul-jade', outcomes: [
        { narrative: 'A brief shriek fades across the reeds, leaving clean pale mineral behind.', items: [{ itemId: 'soul_jade', qty: 1 }], karmaDelta: 4 },
      ]},
    ],
  },
  {
    id: 'enc_dying_beast_mother',
    title: 'Wounded Spirit Beast in a Ravine',
    category: 'beast',
    rarity: 'earth',
    regions: ['bamboo_sea', 'golden_steppe', 'verdant_mist'],
    text: 'A giant scarred wolf drags a bleeding leg beside two trembling pups and a glittering herb tuft. Its chest heaves heavily—still dangerous if cornered.',
    choices: [
      { id: 'finish_beast', label: 'Strike ruthlessly for its core and herbs', outcomes: [
        { narrative: 'Heaven rewards the boldest blade, never the softest sigh.', karmaDelta: -12, triggerCombatEnemyId: 'ridge_wolf' },
      ]},
      { id: 'toss_salve', label: 'Leave a healing salve and retreat quietly', req: { itemId: 'healing_salve' }, outcomes: [
        { narrative: 'At dawn a small bundle of rare herbs rests beside your cold campfire.', removeItemId: 'healing_salve', items: [{ itemId: 'blood_ginseng', qty: 1 }, { itemId: 'marsh_lotus', qty: 1 }], karmaDelta: 14 },
      ]},
    ],
  },
  {
    id: 'enc_corpse_sect_disciple',
    title: 'Freshly Slain Core Disciple',
    category: 'moral',
    rarity: 'earth',
    text: 'Rain washes over a still-warm corpse wearing crisp righteous trim. A cracked jade token and bulging storage pouch sit untouched beside his fist.',
    choices: [
      { id: 'strip_silently', label: 'Empty the pouch and burn the robe', outcomes: [
        { narrative: 'No witness, no grudge. Fortune grows fastest in quiet graves.', stonesDelta: 145, items: [{ itemId: 'qi_pill_jade', qty: 1 }, { itemId: 'sect_badge_iron', qty: 1 }], karmaDelta: -16 },
      ]},
      { id: 'return_badge', label: 'Deliver the badge to his sect for reputation', outcomes: [
        { narrative: 'Elders thank you politely while watching your hands for stolen crumbs.', factionRep: { factionId: 'jade_pavilion', delta: 16 }, stonesDelta: 45, karmaDelta: 10 },
      ]},
    ],
  },
  {
    id: 'enc_thunder_ridge_trib',
    title: 'Stray Sky-Lightning Pillar',
    category: 'celestial',
    rarity: 'heaven',
    regions: ['shattered_sword', 'celestial_ruin'],
    text: 'Purple static claws across bare boulders. A violent discharge strikes the crest every ten breaths—deadly to careless skin, priceless to Thunder aspirants.',
    choices: [
      { id: 'bathe_lightning', label: 'Endure a single arc to temper meridians', attrCheck: 'endurance', successChance: 0.5, outcomes: [
        { narrative: 'Screaming white fire burns impurities clean from your spine!', daoDelta: 16, qiProgressDelta: 24, foundationDelta: 8, hpDelta: -30 },
        { narrative: 'The bolt knocks you unconscious into shale—lucky to breathe at all.', hpDelta: -58, injury: 'Charred Meridians' },
      ]},
      { id: 'gather_copper', label: 'Harvest scorched storm-copper along the rim', outcomes: [
        { narrative: 'Cautious hands still harvest fine treasures.', items: [{ itemId: 'thunder_copper', qty: 2 }, { itemId: 'thunder_bark', qty: 1 }] },
      ]},
    ],
  },
  {
    id: 'enc_mirror_illusion_trial',
    title: 'Frost Mirror Asking One Question',
    category: 'inheritance',
    rarity: 'heaven',
    regions: ['azure_frost', 'celestial_ruin'],
    text: 'A slab of clear glacier reflects not your face, but a grey-haired version dying alone beside empty pill jars. Words ice across the glass: "What would you betray to live another century?"',
    choices: [
      { id: 'answer_all', label: '"Everything save my own Dao."', outcomes: [
        { narrative: 'The mirror shatters into cool brilliant sparks! Unflinching clarity sears away doubt.', daoDelta: 20, stabilityDelta: 16, karmaDelta: -10, items: [{ itemId: 'wisdom_elixir', qty: 1 }] },
      ]},
      { id: 'answer_none', label: '"Nothing worth keeping requires betrayal."', outcomes: [
        { narrative: 'The glass frosts over gently—admirable sentiment, modest reward.', foundationDelta: 12, karmaDelta: 12, daoDelta: 6 },
      ]},
    ],
  },
  {
    id: 'enc_debt_collector_visit',
    title: 'Night-Lantern Account Check',
    category: 'npc',
    rarity: 'spirit',
    text: 'Two quiet runners step smoothly beside your lantern. "A minor acquaintance signed your name onto a dry ledger, friend. Forty stones clears the ink cleanly."',
    choices: [
      { id: 'pay_extort', label: 'Pay forty stones to keep your route quiet', req: { minStones: 40 }, outcomes: [
        { narrative: 'They bow courteously. Buying peace today buys revenge tomorrow.', stonesDelta: -40, factionRep: { factionId: 'night_lantern_syndicate', delta: 8 } },
      ]},
      { id: 'fight_runners', label: 'Cut the ink-carrier down immediately', outcomes: [
        { narrative: 'No ledger survives its keeper’s death.', factionRep: { factionId: 'night_lantern_syndicate', delta: -18 }, triggerCombatEnemyId: 'night_assassin' },
      ]},
    ],
  },
  {
    id: 'enc_cracked_immortal_furnace',
    title: 'Overturned Bronze Pill Kiln',
    category: 'inheritance',
    rarity: 'earth',
    regions: ['crimson_ash', 'celestial_ruin'],
    text: 'Cooled black ash spills from a three-legged cauldron half buried beneath sand. Faint sweet medicinal smoke still leaks around its rim.',
    choices: [
      { id: 'pry_lid', label: 'Pry open the heavy lid slowly', attrCheck: 'strength', successChance: 0.58, outcomes: [
        { narrative: 'Three sealed pearls glow softly amidst ash!', items: [{ itemId: 'qi_pill_jade', qty: 2 }, { itemId: 'foundation_elixir', qty: 1 }], daoDelta: 6 },
        { narrative: 'Trapped slag bursts across your forearms!', hpDelta: -36, injury: 'Kiln Ash Burn', items: [{ itemId: 'cinder_leaf', qty: 2 }] },
      ]},
      { id: 'scrape_dregs', label: 'Scoop ash dregs carefully for alchemy fuel', outcomes: [
        { narrative: 'Even soot from an old master’s kiln holds worth.', items: [{ itemId: 'cinder_leaf', qty: 2 }, { itemId: 'phoenix_ash', qty: 1 }] },
      ]},
    ],
  },
  {
    id: 'enc_hermit_bargain',
    title: 'The Blind Map-Maker',
    category: 'rumour',
    rarity: 'earth',
    text: 'A blind scholar carves contour lines into damp bark using one crooked thumbnail. "Bring me one fresh herb, and I will mark a forgotten vault on your chart."',
    choices: [
      { id: 'give_grass', label: 'Trade Spirit Grass for secret coordinates', req: { itemId: 'spirit_grass' }, outcomes: [
        { narrative: 'He whispers exact landmarks pointing straight toward ancient stone vaults.', removeItemId: 'spirit_grass', rumour: 'An uncharted secret cellar sits tucked near the nearest stone ridge.', items: [{ itemId: 'jade_slip_rumour', qty: 1 }], daoDelta: 4 },
      ]},
      { id: 'steal_bark', label: 'Snatch the carved slab while he listens to wind', outcomes: [
        { narrative: 'Half the lines smudge between your fingers, yet enough survives.', items: [{ itemId: 'spirit_compass_map', qty: 1 }], karmaDelta: -10 },
      ]},
    ],
  },
  {
    id: 'enc_golden_steppe_mirage',
    title: 'Upside-Down Citadel in the Heat',
    category: 'celestial',
    rarity: 'heaven',
    regions: ['golden_steppe', 'crimson_ash'],
    text: 'Shimmering pale walls hang inverted across the cloudless noon sky. A distant bronze bell tolls once—pulling every nearby cultivator into dizzy trance.',
    choices: [
      { id: 'comprehend_illusion', label: 'Track the mirage’s shadow to study Space laws', attrCheck: 'wisdom', successChance: 0.52, outcomes: [
        { narrative: 'Your vision briefly stretches across folded miles!', daoDelta: 22, qiProgressDelta: 20, items: [{ itemId: 'void_shard', qty: 1 }] },
        { narrative: 'Heat exhaustion drags you face-first into scorching sand.', hpDelta: -32, soulDelta: -20 },
      ]},
      { id: 'shield_eyes', label: 'Shield your spirit and march steadily away', outcomes: [
        { narrative: 'Self-control keeps fools from marching off dry cliffs.', stabilityDelta: 10 },
      ]},
    ],
  },
  {
    id: 'enc_wild_herb_guardian',
    title: 'Crimson Root Under Coiled Scales',
    category: 'beast',
    rarity: 'earth',
    regions: ['sunken_jade', 'bamboo_sea', 'crimson_ash'],
    text: 'A thumb-thick Blood Ginseng shimmers beneath a weeping boulder—right beside the sleeping tail of a venomous serpent.',
    choices: [
      { id: 'fight_snake', label: 'Sever its head cleanly and claim the root', outcomes: [
        { narrative: 'The serpent wakes with lightning speed!', triggerCombatEnemyId: 'mire_viper' },
      ]},
      { id: 'pluck_stealth', label: 'Pinch the stem quietly with held breath', attrCheck: 'agility', successChance: 0.54, outcomes: [
        { narrative: 'You vanish behind ferns with the warm root intact.', items: [{ itemId: 'blood_ginseng', qty: 1 }], daoDelta: 4 },
        { narrative: 'Loose gravel slides—fangs whip toward your ankle!', triggerCombatEnemyId: 'mire_viper' },
      ]},
    ],
  },
  {
    id: 'enc_demonic_recruit',
    title: 'Ashen Fang Blood Offer',
    category: 'sect',
    rarity: 'earth',
    regions: ['crimson_ash', 'obsidian_abyss'],
    text: 'A scarred deacon eyes your ruthless aura and flicks a crimson pill toward you. "Righteous hypocrisy slows men down. Take this and shed one cowardly rule."',
    choices: [
      { id: 'accept_pill', label: 'Swallow the fierce stimulant immediately', outcomes: [
        { narrative: 'Heat explodes through every channel—crude power bought with bruised calm.', qiProgressDelta: 30, stabilityDelta: -14, foundationDelta: -5, karmaDelta: -15, factionRep: { factionId: 'ashen_fang_cult', delta: 14 } },
      ]},
      { id: 'pocket_sell', label: 'Pocket the pill and smile politely', outcomes: [
        { narrative: 'Accepting leverage without swallowing poison is pure pragmatism.', items: [{ itemId: 'blood_pill_crude', qty: 1 }], daoDelta: 4 },
      ]},
    ],
  },
  {
    id: 'enc_ancient_stele',
    title: 'Weathered Nine-Petal Stele',
    category: 'inheritance',
    rarity: 'heaven',
    regions: ['celestial_ruin', 'verdant_mist', 'azure_frost'],
    text: 'Half-sunk obsidian bears nine eroded petals surrounding a line of crisp ancient script: "Heaven takes ten parts and leaves one gap for stubborn souls."',
    choices: [
      { id: 'meditate_stele', label: 'Sit beneath the inscription for fifteen days', outcomes: [
        { narrative: 'Fragments of ancient law echo faintly through your chest.', daoDelta: 18, qiProgressDelta: 18, foundationDelta: 6, advanceDays: 15 },
      ]},
      { id: 'rub_script', label: 'Press ink onto cloth to sell copies', outcomes: [
        { narrative: 'Collectors pay warmly for crisp rubbings of lost eras.', items: [{ itemId: 'jade_slip_rumour', qty: 2 }], stonesDelta: 55 },
      ]},
    ],
  },
  {
    id: 'enc_immortal_remnant_whispers',
    title: 'Voices Inside a Broken Jade Coffin',
    category: 'inheritance',
    rarity: 'immortal',
    regions: ['obsidian_abyss', 'celestial_ruin'],
    minRealm: 'core_condensation',
    text: 'A fractured white coffin lies propped open by roots. A calm ancient voice offers one breath of forgotten knowledge—if you spill a drop of your core blood.',
    choices: [
      { id: 'offer_blood', label: 'Feed the coffin a drop of essence blood', outcomes: [
        { narrative: 'Ice-cold scripture floods your forehead while weakness lingers inside your ribs.', hpDelta: -90, foundationDelta: -6, daoDelta: 38, items: [{ itemId: 'manual_river_echo', qty: 1 }] },
      ]},
      { id: 'smash_coffin', label: 'Blast the remnant before it tricks you', outcomes: [
        { narrative: 'An ancient wraith shrieks out of shattered jade!', triggerCombatEnemyId: 'soul_lantern_wraith' },
      ]},
    ],
  },
  {
    id: 'enc_tax_bandit_checkpoint',
    title: 'Rope Across the Timber Bridge',
    category: 'combat',
    rarity: 'mortal',
    regions: ['verdant_mist', 'bamboo_sea', 'golden_steppe'],
    text: 'A knotted hemp rope bars the sole dry crossing. Lean spearmen grin beside a brass gong.',
    choices: [
      { id: 'break_bridge', label: 'Cut the rope and force passage', outcomes: [
        { narrative: 'Mercy at checkpoints invites three more checkpoints tomorrow.', triggerCombatEnemyId: 'mountain_bandit' },
      ]},
      { id: 'pay_toll_bridge', label: 'Drop 25 spirit stones and keep moving', req: { minStones: 25 }, outcomes: [
        { narrative: 'A quick toll buys clean shoes and intact ribs.', stonesDelta: -25 },
      ]},
    ],
  },
  {
    id: 'enc_wandering_alchemist_trade',
    title: 'Cart of Smoking Ceramic Jars',
    category: 'merchant',
    rarity: 'spirit',
    text: 'An eccentric apothecary rattles past pulling a cart smelling sharply of sulfur and sweet mint.',
    choices: [
      { id: 'trade_pelts', label: 'Trade beast pelt for healing salve', req: { itemId: 'beast_pelt' }, outcomes: [
        { narrative: 'Fair barter keeps wanderers breathing through winter.', removeItemId: 'beast_pelt', items: [{ itemId: 'healing_salve', qty: 2 }] },
      ]},
      { id: 'buy_tea', label: 'Buy calming tea brick (28 Stones)', req: { minStones: 28 }, outcomes: [
        { narrative: 'Warm bitter tea steadies frantic Qi better than pride.', stonesDelta: -28, items: [{ itemId: 'calming_tea', qty: 2 }] },
      ]},
    ],
  },
  {
    id: 'enc_blood_moon_wolf_pack',
    title: 'Howling Beneath Copper Clouds',
    category: 'beast',
    rarity: 'earth',
    regions: ['golden_steppe', 'crimson_ash', 'obsidian_abyss'],
    text: 'Red moonlight turns grass into knives. A frenzied pack locks straight onto your spirit aura.',
    choices: [
      { id: 'stand_ground', label: 'Draw steel and hold high ground', outcomes: [
        { narrative: 'You brace against the snapping vanguard.', triggerCombatEnemyId: 'ash_hound' },
      ]},
      { id: 'toss_talisman', label: 'Burn an escape talisman immediately', req: { itemId: 'talisman_escape' }, outcomes: [
        { narrative: 'Wind snaps you thirty yards past their jaws cleanly.', removeItemId: 'talisman_escape', stabilityDelta: 6 },
      ]},
    ],
  },
  {
    id: 'enc_abandoned_mine_vein',
    title: 'Collapsing Cold-Iron Shaft',
    category: 'inheritance',
    rarity: 'spirit',
    regions: ['shattered_sword', 'golden_steppe'],
    text: 'Rotting timbers frame a narrow pit glittering faintly with untouched metallic seams.',
    choices: [
      { id: 'mine_deep', label: 'Crawl deep and pry out fresh ore', attrCheck: 'endurance', successChance: 0.6, outcomes: [
        { narrative: 'You haul out clean Cold-Iron and jade shards before pebbles shift.', items: [{ itemId: 'spirit_ore', qty: 3 }, { itemId: 'mist_jade_stone', qty: 1 }], daoDelta: 3 },
        { narrative: 'Timber snaps over your shoulder! Lucky to crawl out with bruising.', hpDelta: -28, injury: 'Crushed Shoulder', items: [{ itemId: 'spirit_ore', qty: 1 }] },
      ]},
    ],
  },
  {
    id: 'enc_silent_scholar_riddle',
    title: 'Stone Tablet of Three Seals',
    category: 'rumour',
    rarity: 'earth',
    regions: ['azure_frost', 'bamboo_sea'],
    text: 'A neat brass plaque challenges passersby to break one logical paradox etched beside dry ink.',
    choices: [
      { id: 'solve_riddle', label: 'Deduce the hidden third premise', attrCheck: 'wisdom', successChance: 0.56, outcomes: [
        { narrative: 'The plaque slides open yielding a crisp elixir and archivist notes.', items: [{ itemId: 'calming_pill', qty: 1 }, { itemId: 'jade_slip_rumour', qty: 1 }], daoDelta: 10 },
        { narrative: 'Nothing shifts—only gentle wind mocking your haste.', daoDelta: 2 },
      ]},
    ],
  },
  {
    id: 'enc_frost_crevasse',
    title: 'Singing Blue Glacier Crack',
    category: 'trap',
    rarity: 'earth',
    regions: ['azure_frost'],
    text: 'A pale orchid leans precariously over bottomless turquoise ice echoing like crying glass.',
    choices: [
      { id: 'reach_orchid', label: 'Hook the stem carefully with rope', attrCheck: 'agility', successChance: 0.58, outcomes: [
        { narrative: 'You claim the prized Silent-Frost Orchid without cracking the lip.', items: [{ itemId: 'frost_orchid', qty: 1 }], daoDelta: 5 },
        { narrative: 'Rime slices open your cheek before you drag yourself free.', hpDelta: -34, injury: 'Frostbite Cut' },
      ]},
    ],
  },
  {
    id: 'enc_crimson_forge_apprentice',
    title: 'Overheated Furnace Duel',
    category: 'npc',
    rarity: 'earth',
    regions: ['crimson_ash', 'shattered_sword'],
    text: 'A sweating smith bellows for fresh ore before his prized blade cracks in quenching oil.',
    choices: [
      { id: 'supply_ore', label: 'Toss him Cold-Iron Spirit Ore', req: { itemId: 'spirit_ore' }, outcomes: [
        { narrative: 'Grateful beyond speech, he hands you a freshly tempered ring and stones.', removeItemId: 'spirit_ore', stonesDelta: 75, items: [{ itemId: 'talisman_ward', qty: 1 }], daoDelta: 6 },
      ]},
      { id: 'watch_crack', label: 'Wait until the furnace bursts and scavenge scraps', outcomes: [
        { narrative: 'Shrapnel whistles past—you snatch an unbroken blade shard.', items: [{ itemId: 'sword_iron_shard', qty: 1 }], karmaDelta: -8 },
      ]},
    ],
  },
  {
    id: 'enc_forgotten_grave_mound',
    title: 'Rain-Washed Unnamed Mound',
    category: 'moral',
    rarity: 'spirit',
    text: 'Floodwater exposes a waxed iron box pinned beneath a mossy headstone.',
    choices: [
      { id: 'dig_grave', label: 'Crack the seal and claim what the dead cannot spend', outcomes: [
        { narrative: 'Ancient coins and an intact talisman glint inside.', stonesDelta: 68, items: [{ itemId: 'old_copper_coin', qty: 1 }, { itemId: 'talisman_ward', qty: 1 }], karmaDelta: -10 },
      ]},
      { id: 'rebury', label: 'Cover the headstone cleanly and bow once', outcomes: [
        { narrative: 'Your heart settles strangely calm before dusk.', stabilityDelta: 12, karmaDelta: 8 },
      ]},
    ],
  },
  {
    id: 'enc_sky_lantern_merchant',
    title: 'Floating Auction Courier',
    category: 'auction',
    rarity: 'earth',
    text: 'A paper lantern drifts silently down to your palm holding an invitation marked with gold wax and a complimentary appraisal note.',
    choices: [
      { id: 'accept_invite', label: 'Pocket the merchant note and update leads', outcomes: [
        { narrative: 'Another grand round of bidding approaches across the continent.', items: [{ itemId: 'spirit_stone_note', qty: 1 }], rumour: 'Rare earth and heaven-grade relics will appear at the next Grand Auction.' },
      ]},
    ],
  },
  {
    id: 'enc_void_tide_surge',
    title: 'Black-Star Tide in the Abyss',
    category: 'celestial',
    rarity: 'immortal',
    regions: ['obsidian_abyss', 'celestial_ruin'],
    minRealm: 'nascent_sovereign',
    text: 'Gravity momentarily loosens across jagged cliffs as silent purple motes pour upward into cracked clouds.',
    choices: [
      { id: 'absorb_tide', label: 'Ride the dangerous surge for Space comprehension', outcomes: [
        { narrative: 'Every joint groans while your inner sense of distance fractures and reforms.', hpDelta: -80, daoDelta: 34, qiProgressDelta: 28, items: [{ itemId: 'void_shard', qty: 2 }] },
      ]},
      { id: 'anchor_ward', label: 'Drop a formation and wait out the storm', outcomes: [
        { narrative: 'You preserve your foundation while collecting loose star-moss.', items: [{ itemId: 'starlight_moss', qty: 1 }], stabilityDelta: 10 },
      ]},
    ],
  },
  {
    id: 'enc_sect_spy_whisper',
    title: 'Bribe Offer Under Pine Shadows',
    category: 'sect',
    rarity: 'earth',
    text: 'A quiet courier slips beside you offering ninety spirit stones simply to leave one unmarked letter inside the next town’s inn.',
    choices: [
      { id: 'deliver_blind', label: 'Take ninety stones and ask zero questions', outcomes: [
        { narrative: 'Gold carries no conscience.', stonesDelta: 90, karmaDelta: -8, fameDelta: 2 },
      ]},
      { id: 'read_and_burn', label: 'Break the wax to steal its secret instead', outcomes: [
        { narrative: 'Inside lies blackmail on a regional elder—sharp currency in dark markets.', items: [{ itemId: 'blood_contract_scroll', qty: 1 }], daoDelta: 6 },
      ]},
    ],
  },
];
