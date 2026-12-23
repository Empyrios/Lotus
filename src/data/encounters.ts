import type { EncounterDef } from '../core/types';
import { EXTRA_ENCOUNTERS } from './encounters_extra';

const BASE_ENCOUNTERS: readonly EncounterDef[] = [
  // ================= INHERITANCES & OPPORTUNITIES =================
  {
    id: 'enc_moss_cave_script',
    title: 'Collapsed Moss Grotto',
    category: 'inheritance',
    rarity: 'spirit',
    unique: true,
    regions: ['verdant_mist', 'shattered_sword'],
    text: 'A landslide reveals a narrow stone throat lined with dry oil-lamps. Half-submerged beneath silt rests a lacquer box tied with rotting crimson string—and fresh bootprints lead halfway in before stopping abruptly.',
    choices: [
      {
        id: 'inspect_traps',
        label: 'Probe the silt slowly for array-pegs',
        attrCheck: 'wisdom',
        successChance: 0.65,
        outcomes: [
          {
            narrative: 'Your stick snaps a buried trip-wire, releasing harmless dust. Inside the lacquer box lie an unmarked relic, spirit stones, and a clean cultivation manual.',
            stonesDelta: 65,
            items: [
              { itemId: 'unidentified_relic', qty: 1, unidentified: true },
              { itemId: 'manual_tide_veil', qty: 1 },
            ],
            daoDelta: 4,
            setFlag: 'looted_moss_grotto',
            titleId: 'inheritance_heir',
          },
          {
            narrative: 'You spot the wire a breath too late. Needle-bolts graze your ribs, though you pry the box open before scrambling out.',
            hpDelta: -24,
            stonesDelta: 45,
            items: [{ itemId: 'qi_pill_minor', qty: 2 }],
            injury: 'Needle-Graze Rib',
            setFlag: 'looted_moss_grotto',
          },
        ],
      },
      {
        id: 'rush_in',
        label: 'Seize the box and retreat at full speed',
        attrCheck: 'agility',
        successChance: 0.55,
        outcomes: [
          {
            narrative: 'You snatch the box ahead of falling gravel and burst free into daylight with barely a scratch.',
            stonesDelta: 55,
            items: [{ itemId: 'unidentified_relic', qty: 1, unidentified: true }],
            setFlag: 'looted_moss_grotto',
          },
          {
            narrative: 'A rusted spring-blade tears your shoulder and snaps shut over half your haul.',
            hpDelta: -32,
            stonesDelta: 20,
            injury: 'Rusted Blade Tear',
            setFlag: 'looted_moss_grotto',
          },
        ],
      },
      {
        id: 'leave_rumour',
        label: 'Seal the mouth and memorize it for later',
        outcomes: [
          {
            narrative: 'Patience keeps fools alive. You copy the ridge landmarks onto jade powder—a secret worth selling or claiming when stronger.',
            items: [{ itemId: 'jade_slip_rumour', qty: 1 }],
            daoDelta: 2,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_dying_rogue',
    title: 'The Bleeding Senior on the Ridge',
    category: 'moral',
    rarity: 'spirit',
    text: 'An elderly cultivator leans against a wet cedar, black blood pooling beneath his knees. He presses a wrapped scroll toward you with trembling fingers: "My disciple poisoned my tea before stealing my furnace ring. Take this to Jade Pavilion—and avenge an old man."',
    choices: [
      {
        id: 'search_him',
        label: 'Offer him calming tea while quietly checking his purse',
        req: { itemId: 'calming_tea' },
        outcomes: [
          {
            narrative: 'Relaxed by the warm tea, his grip loosens and he mutters the hidden latch of his sleeve. You obtain his true manual and stones without spilling a drop more blood.',
            removeItemId: 'calming_tea',
            stonesDelta: 80,
            items: [{ itemId: 'manual_lantern_gaze', qty: 1 }],
            karmaDelta: -4,
            daoDelta: 3,
          },
        ],
      },
      {
        id: 'finish_and_loot',
        label: 'Strike swiftly and strip his corpse before patrols arrive',
        outcomes: [
          {
            narrative: 'He exhales not a curse, only a dry chuckle: "Good... you will live longer than I did." His pouch weighs heavy in your palm.',
            stonesDelta: 95,
            items: [
              { itemId: 'qi_pill_jade', qty: 1 },
              { itemId: 'sect_badge_iron', qty: 1 },
            ],
            karmaDelta: -18,
            fameDelta: 2,
            titleId: 'first_blood',
          },
        ],
      },
      {
        id: 'bind_wounds',
        label: 'Spend a salve to stabilize him and ask questions',
        req: { itemId: 'healing_salve' },
        outcomes: [
          {
            narrative: 'He refuses to die quietly and teaches you an unrecorded breathing trick alongside a genuine rumour about a marsh vault.',
            removeItemId: 'healing_salve',
            qiProgressDelta: 18,
            daoDelta: 5,
            karmaDelta: 12,
            rumour: 'A drowned pagoda south of Sunken Jade hides an unguarded lotus root every autumn.',
          },
        ],
      },
      {
        id: 'walk_away',
        label: 'Bow silently and leave him to heaven',
        outcomes: [
          {
            narrative: 'His curses fade behind the rain. In a cutthroat world, refusing unasked debts is its own discipline.',
            stabilityDelta: 5,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_trap_shrine',
    title: 'The Smiling Stone Shrine',
    category: 'trap',
    rarity: 'earth',
    regions: ['sunken_jade', 'crimson_ash', 'obsidian_abyss'],
    text: 'A spotless shrine sits untouched amid ruined walls. Fresh peaches glow softly beside a golden incenser burning amber smoke. Not a single insect dares cross its steps.',
    choices: [
      {
        id: 'deduce_illusion',
        label: 'Hold your breath and dissect the incense pattern',
        req: { minAttr: { wisdom: 12 } },
        outcomes: [
          {
            narrative: 'The "peaches" melt into chalky bone-dust. Beneath the cracked altar rests a concealed Soul-Jade left by the illusionist who died waiting for richer prey.',
            items: [
              { itemId: 'soul_jade', qty: 1 },
              { itemId: 'spirit_stone_note', qty: 1 },
            ],
            daoDelta: 8,
            karmaDelta: 2,
          },
        ],
      },
      {
        id: 'snatch_peach',
        label: 'Take the offering despite the silence',
        outcomes: [
          {
            narrative: 'The smoke snaps inward like a snare! A carved guardian lurches from the alcove, jaws rattling.',
            stabilityDelta: -10,
            triggerCombatEnemyId: 'stone_puppet',
          },
        ],
      },
      {
        id: 'burn_shrine',
        label: 'Toss a spark into the incense and watch from cover',
        attrCheck: 'luck',
        successChance: 0.6,
        outcomes: [
          {
            narrative: 'The dry altar detonates in violet ash, blowing open a stash of preserved talismans.',
            items: [
              { itemId: 'talisman_ward', qty: 2 },
              { itemId: 'talisman_escape', qty: 1 },
            ],
            daoDelta: 3,
          },
          {
            narrative: 'Backlash sears your sleeves and draws hostile stares from unseen hills.',
            hpDelta: -22,
            stabilityDelta: -6,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_mysterious_peddler',
    title: 'The Rain-Soaked Relic Peddler',
    category: 'merchant',
    rarity: 'spirit',
    text: 'A hunchbacked merchant spreads waxed cloth across a boulder. Three dusty objects sit beside a rusted abacus: a tarnished bronze relic, a gilded silk manual, and a small bottle radiating faint warmth.',
    choices: [
      {
        id: 'buy_relic',
        label: 'Buy the tarnished bronze relic (65 Stones)',
        req: { minStones: 65 },
        outcomes: [
          {
            narrative: 'The peddler grins with missing molars and pockets your stones before melting into the fog. The relic hums faintly against your palm.',
            stonesDelta: -65,
            items: [{ itemId: 'unidentified_relic', qty: 1, unidentified: true }],
          },
        ],
      },
      {
        id: 'buy_manual',
        label: 'Buy the gilded manual (45 Stones)',
        req: { minStones: 45 },
        outcomes: [
          {
            narrative: 'Either an astonishing steal or an expensive lesson in vanity. The silk feels unmistakably genuine—for now.',
            stonesDelta: -45,
            items: [{ itemId: 'fake_manual_scroll', qty: 1, unidentified: true }],
          },
        ],
      },
      {
        id: 'buy_bottle',
        label: 'Purchase the warm vial (50 Stones)',
        req: { minStones: 50 },
        outcomes: [
          {
            narrative: 'Inside swirls genuine Dew-Drop essence mixed with clear jade extract.',
            stonesDelta: -50,
            items: [{ itemId: 'qi_pill_jade', qty: 1 }],
            daoDelta: 2,
          },
        ],
      },
      {
        id: 'intimidate',
        label: 'Grip your blade and demand his "honest" price',
        attrCheck: 'strength',
        successChance: 0.45,
        outcomes: [
          {
            narrative: 'The old man sighs, tossing a handful of spirit coins and a rumour slip at your boots before retreating.',
            stonesDelta: 40,
            items: [{ itemId: 'jade_slip_rumour', qty: 1 }],
            karmaDelta: -10,
          },
          {
            narrative: 'His hunched back straightens with terrifying speed. Before you blink, a palm strike sends you skidding into mud.',
            hpDelta: -36,
            stonesDelta: -20,
            injury: 'Bruised Sternum',
          },
        ],
      },
      {
        id: 'decline',
        label: 'Nod politely and walk past',
        outcomes: [
          {
            narrative: '"Careful travelers live to see the auction," he calls after you.',
            stabilityDelta: 3,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_qi_bloom_event',
    title: 'Sudden Spirit-Tide Bloom',
    category: 'celestial',
    rarity: 'earth',
    text: 'Pale ribbons of mist rise from cracks in the earth, chiming like distant bells. Local birds fall silent as pure ambient Qi thickens around your boots.',
    choices: [
      {
        id: 'meditate_tide',
        label: 'Drop into lotus posture and drink the tide',
        outcomes: [
          {
            narrative: 'For ten breathless days you ride the surge without forcing it. Your meridians hum cleaner than before.',
            qiProgressDelta: 30,
            daoDelta: 6,
            stabilityDelta: 8,
            advanceDays: 10,
          },
        ],
      },
      {
        id: 'harvest_dew',
        label: 'Condense the mist into rare herbs and vials',
        attrCheck: 'wisdom',
        successChance: 0.7,
        outcomes: [
          {
            narrative: 'You bottle shimmering dew-beads and pluck fresh lotus petals sprouting along the seam.',
            items: [
              { itemId: 'marsh_lotus', qty: 2 },
              { itemId: 'qi_pill_jade', qty: 1 },
            ],
            daoDelta: 3,
          },
          {
            narrative: 'The mist condenses clumsily, leaving only common spirit grass—and a rival spots your smoke.',
            items: [{ itemId: 'spirit_grass', qty: 3 }],
            triggerCombatEnemyId: 'rogue_scavenger',
          },
        ],
      },
      {
        id: 'sell_location',
        label: 'Record the temporary vein to sell as intelligence',
        outcomes: [
          {
            narrative: 'Sect surveyors pay richly for timely maps of erupting spirit veins.',
            items: [{ itemId: 'spirit_compass_map', qty: 1 }],
            stonesDelta: 35,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_sect_recruiter',
    title: 'Jade Pavilion Boundary Audit',
    category: 'sect',
    rarity: 'mortal',
    regions: ['verdant_mist'],
    text: 'Two Jade Pavilion outer disciples block the stone culvert beside a wooden tally-board. "Show your tribute slip, independent walker, or pay thirty spirit stones to pass this ridge."',
    choices: [
      {
        id: 'pay_toll',
        label: 'Pay the thirty-stone road toll quietly',
        req: { minStones: 30 },
        outcomes: [
          {
            narrative: 'They stamp your sleeve with green wax and lose interest immediately. Righteous order always leaves a receipt.',
            stonesDelta: -30,
            factionRep: { factionId: 'jade_pavilion', delta: 6 },
            karmaDelta: 2,
          },
        ],
      },
      {
        id: 'bribe_rumour',
        label: 'Offer an encrypted rumour slip instead of coin',
        req: { itemId: 'jade_slip_rumour' },
        outcomes: [
          {
            narrative: 'Their senior scans the jade strip, blinks, and waves you through with sudden courtesy.',
            removeItemId: 'jade_slip_rumour',
            factionRep: { factionId: 'jade_pavilion', delta: 12 },
            fameDelta: 3,
          },
        ],
      },
      {
        id: 'challenge_patrol',
        label: 'Refuse and draw your weapon',
        outcomes: [
          {
            narrative: 'The younger disciple scowls and draws cold steel to make an example of you.',
            factionRep: { factionId: 'jade_pavilion', delta: -14 },
            triggerCombatEnemyId: 'corrupt_disciple',
          },
        ],
      },
      {
        id: 'detour_mist',
        label: 'Slip through the pine gulley unseen',
        attrCheck: 'agility',
        successChance: 0.65,
        outcomes: [
          {
            narrative: 'You skirt the ridge without dropping a pebble, spotting wild spirit grass along the forgotten trail.',
            items: [{ itemId: 'spirit_grass', qty: 2 }],
            daoDelta: 2,
          },
          {
            narrative: 'You slide down loose shale, bruising your ankle before escaping sight.',
            hpDelta: -14,
            injury: 'Sprained Ankle',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_ancient_duel_scar',
    title: 'Thousand-Edge Canyon Scar',
    category: 'inheritance',
    rarity: 'earth',
    regions: ['shattered_sword'],
    text: 'A vertical groove slices thirty yards clean through granite. Ambient sword-intent hums quietly inside the crack, raising goosebumps along your forearms.',
    choices: [
      {
        id: 'study_groove',
        label: 'Sit beside the groove and trace its cutting rhythm',
        outcomes: [
          {
            narrative: 'Your mind bleeds lightly from the pressure, yet a sharp sliver of sword comprehension locks into place.',
            hpDelta: -12,
            daoDelta: 12,
            qiProgressDelta: 14,
            items: [{ itemId: 'sword_iron_shard', qty: 1 }],
            advanceDays: 5,
          },
        ],
      },
      {
        id: 'pry_fragment',
        label: 'Pry loose an embedded sword fragment',
        attrCheck: 'strength',
        successChance: 0.6,
        outcomes: [
          {
            narrative: 'The granite shatters, freeing an ancient blade shard and a tattered scroll tucked behind it.',
            items: [
              { itemId: 'sword_iron_shard', qty: 2 },
              { itemId: 'manual_iron_will_draw', qty: 1 },
            ],
            daoDelta: 5,
          },
          {
            narrative: 'Dormant sword-Qi slices back across your knuckles, leaving stinging scars.',
            hpDelta: -28,
            items: [{ itemId: 'sword_iron_shard', qty: 1 }],
            injury: 'Sword-Qi Scarring',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_marsh_whisper',
    title: 'Sunken Lantern Pagoda',
    category: 'chain',
    rarity: 'earth',
    regions: ['sunken_jade'],
    forbidFlag: 'visited_sunken_pagoda',
    text: 'Half a bronze bell juts above green water. As your pole touches its rim, muffled knocking answers from below—three taps, pause, three taps.',
    choices: [
      {
        id: 'dive_in',
        label: 'Hold a breath pill and dive beneath the reeds',
        attrCheck: 'endurance',
        successChance: 0.6,
        outcomes: [
          {
            narrative: 'You breach an air-pocket lining a sealed bronze door stamped with a nine-petal mark. A waterlogged clue points to an inner sanctuary.',
            setFlag: 'visited_sunken_pagoda',
            items: [
              { itemId: 'marsh_lotus', qty: 2 },
              { itemId: 'marsh_pearl', qty: 1 },
            ],
            daoDelta: 6,
            nextStageId: 'enc_marsh_vault_stage2',
          },
          {
            narrative: 'A pale-reed viper strikes your wrist in the murk before you kick free to the surface.',
            setFlag: 'visited_sunken_pagoda',
            hpDelta: -20,
            triggerCombatEnemyId: 'mire_viper',
          },
        ],
      },
      {
        id: 'knock_back',
        label: 'Tap the bell twice in answering cadence',
        req: { minAttr: { wisdom: 11 } },
        outcomes: [
          {
            narrative: 'A sunken latch grinds open, lifting a sealed stone casket straight to the surface.',
            setFlag: 'visited_sunken_pagoda',
            items: [{ itemId: 'manual_miasma', qty: 1 }, { itemId: 'soul_lamp_oil', qty: 2 }],
            daoDelta: 8,
            nextStageId: 'enc_marsh_vault_stage2',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_marsh_vault_stage2',
    title: 'Inner Cellar of the Drowned Lotus',
    category: 'chain',
    rarity: 'heaven',
    unique: true,
    regions: ['sunken_jade'],
    reqFlag: 'visited_sunken_pagoda',
    forbidFlag: 'claimed_drowned_lotus',
    text: 'Green lamplight reveals a stone lotus basin drained dry save for one thick glowing root. Inscribed on the rim: "What heals the root rots the borrower."',
    choices: [
      {
        id: 'claim_lotus',
        label: 'Sever the Thousand-Autumn Lotus Heart',
        outcomes: [
          {
            narrative: 'A cold shiver races up your sleeve—a magnificent treasure, though the drowned basin collapses behind you with a thunderous sigh.',
            setFlag: 'claimed_drowned_lotus',
            items: [{ itemId: 'thousand_year_lotus', qty: 1 }],
            daoDelta: 12,
            stabilityDelta: -8,
            titleId: 'inheritance_heir',
          },
        ],
      },
      {
        id: 'study_inscription',
        label: 'Leave the root and transcribe the basin’s formation lines',
        outcomes: [
          {
            narrative: 'You gain serene comprehension of healing arrays and escape without waking the basin’s curse.',
            setFlag: 'claimed_drowned_lotus',
            daoDelta: 18,
            foundationDelta: 10,
            items: [{ itemId: 'manual_heaven_shield', qty: 1 }],
          },
        ],
      },
    ],
  },
  {
    id: 'enc_blood_altar_choice',
    title: 'Warming Blood Altar',
    category: 'moral',
    rarity: 'earth',
    regions: ['crimson_ash', 'obsidian_abyss'],
    text: 'Three bound travellers kneel around a crimson trench carved into flat basalt. Two Ashen Fang initiates have paused mid-ritual to watch you approach. "Help steady the outer peg, wanderer, and we split the blood-core fifty-fifty."',
    choices: [
      {
        id: 'aid_ritual',
        label: 'Steady the outer peg and claim your half',
        outcomes: [
          {
            narrative: 'The screaming ends beneath a thick scarlet flash. Your pockets weigh heavier; your conscience grows quieter.',
            stonesDelta: 140,
            items: [
              { itemId: 'blood_pill_crude', qty: 2 },
              { itemId: 'blood_vial', qty: 2 },
            ],
            karmaDelta: -26,
            qiProgressDelta: 16,
            stabilityDelta: -8,
            factionRep: { factionId: 'ashen_fang_cult', delta: 15 },
            factionRep2: undefined as never,
          } as never,
        ],
      },
      {
        id: 'ambush_initiates',
        label: 'Strike the initiates while their hands are full',
        outcomes: [
          {
            narrative: 'Blood spills on basalt either way—better theirs than yours.',
            karmaDelta: 14,
            fameDelta: 6,
            factionRep: { factionId: 'ashen_fang_cult', delta: -18 },
            triggerCombatEnemyId: 'blood_butcher',
          },
        ],
      },
      {
        id: 'negotiate_release',
        label: 'Pay them off with a spirit core to turn away',
        req: { itemId: 'beast_core_spirit' },
        outcomes: [
          {
            narrative: 'Pragmatism outweighs cruelty. They pocket the core, shrug, and leave the captives untied behind the rocks.',
            removeItemId: 'beast_core_spirit',
            karmaDelta: 18,
            fameDelta: 8,
            stonesDelta: 30,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_frost_library',
    title: 'Frozen Tea-Pavilion of Silent Mirrors',
    category: 'inheritance',
    rarity: 'earth',
    regions: ['azure_frost'],
    text: 'A blue-tiled kiosk stands intact inside swirling snow. An empty stone chessboard holds three black stones opposing one white pebble. A faint plaque promises insight to whoever places the fourth.',
    choices: [
      {
        id: 'solve_board',
        label: 'Play the sacrificing corner move',
        attrCheck: 'wisdom',
        successChance: 0.58,
        outcomes: [
          {
            narrative: 'Ice cracks along the rail, opening a frost-sealed drawer holding a Time-path shard and archivist notes.',
            items: [
              { itemId: 'frost_orchid', qty: 1 },
              { itemId: 'manual_deduce_flaw', qty: 1 },
            ],
            daoDelta: 14,
          },
          {
            narrative: 'The stones turn cold as grave-iron, snapping your wrist lightly before resetting.',
            soulDelta: -18,
            daoDelta: 3,
          },
        ],
      },
      {
        id: 'sweep_board',
        label: 'Meditate before the stillness until dawn',
        outcomes: [
          {
            narrative: 'Snow gathers upon your sleeves while your mind clears of impatient clutter.',
            stabilityDelta: 18,
            daoDelta: 7,
            advanceDays: 3,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_void_fissure',
    title: 'Whispering Obsidian Crack',
    category: 'celestial',
    rarity: 'heaven',
    regions: ['obsidian_abyss'],
    minRealm: 'spirit_sea',
    text: 'A vertical tear hangs half a foot above black scree, humming like torn silk. Faint sparks of violet dust drift out before snapping back in.',
    choices: [
      {
        id: 'skim_shards',
        label: 'Scoop drifting void shards with shielded tongs',
        attrCheck: 'agility',
        successChance: 0.55,
        outcomes: [
          {
            narrative: 'You snatch rare obsidian fragments before the rift snaps shut like jaws.',
            items: [{ itemId: 'void_shard', qty: 2 }],
            daoDelta: 15,
          },
          {
            narrative: 'The seam whips back, shredding your robe and summoning a hungry rift stalker.',
            hpDelta: -60,
            triggerCombatEnemyId: 'abyss_void_stalker',
          },
        ],
      },
      {
        id: 'observe_space',
        label: 'Spend a month comprehending the folded horizon',
        outcomes: [
          {
            narrative: 'Distance bends faintly in your peripheral vision. Space-path comprehension blossoms.',
            daoDelta: 24,
            qiProgressDelta: 22,
            advanceDays: 30,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_beast_pack',
    title: 'Territorial Spirit Pack',
    category: 'beast',
    rarity: 'mortal',
    regions: ['verdant_mist', 'shattered_sword'],
    text: 'Yellow eyes glitter between wet fern fronds. Low growls circle your campfire before a scarred alpha steps into the orange glow.',
    choices: [
      {
        id: 'fight_alpha',
        label: 'Draw steel and confront the alpha directly',
        outcomes: [
          {
            narrative: 'Better to break the pack’s nerve than flee uphill in the dark.',
            triggerCombatEnemyId: 'ridge_wolf',
          },
        ],
      },
      {
        id: 'toss_herb',
        label: 'Toss spirit grass and back calmly downwind',
        req: { itemId: 'spirit_grass' },
        outcomes: [
          {
            narrative: 'The alpha sniffs the bundle, decides flesh costs too much effort tonight, and withdraws.',
            removeItemId: 'spirit_grass',
            stabilityDelta: 4,
          },
        ],
      },
      {
        id: 'flee_ridge',
        label: 'Kick dirt across the fire and sprint for high ground',
        attrCheck: 'agility',
        successChance: 0.72,
        outcomes: [
          {
            narrative: 'You escape into thorny brush without shedding blood.',
            advanceDays: 1,
          },
          {
            narrative: 'Fangs catch your calf before you scramble up a cedar.',
            hpDelta: -20,
            injury: 'Wolf Bite',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_npc_encounter_generic',
    title: 'Crossroads Encounter with a Fellow Cultivator',
    category: 'npc',
    rarity: 'spirit',
    text: 'Beneath a swaying roadside lantern stands another cultivator measuring your posture with quiet calculation. In this world, every smile weighs gain against risk.',
    choices: [
      {
        id: 'exchange_intel',
        label: 'Share a rumour and probe their intentions',
        outcomes: [
          {
            narrative: 'You trade terse observations over bitter tea. Both sides leave slightly wiser—and slightly more guarded.',
            npcRelationDelta: 12,
            daoDelta: 3,
            rumour: 'An upcoming auction at Golden Abacus Pavilion will feature an unidentified relic.',
          },
        ],
      },
      {
        id: 'offer_gift',
        label: 'Present a minor spirit pill to buy goodwill',
        req: { itemId: 'qi_pill_minor' },
        outcomes: [
          {
            narrative: 'Their eyebrows lift slightly before accepting with a polished bow. "I remember small debts."',
            removeItemId: 'qi_pill_minor',
            npcRelationDelta: 24,
            karmaDelta: 3,
          },
        ],
      },
      {
        id: 'challenge_npc',
        label: 'Demand their spirit stones or draw blades',
        outcomes: [
          {
            narrative: 'Cold Qi flares between you as lantern-shadows lengthen across the mud.',
            npcRelationDelta: -30,
            karmaDelta: -10,
            triggerNpcCombat: true,
          },
        ],
      },
      {
        id: 'part_ways',
        label: 'Salute from a safe distance and continue on',
        outcomes: [
          {
            narrative: 'Caution keeps strangers polite.',
            npcRelationDelta: 2,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_rumour_teahouse',
    title: 'Whispers in the Roadside Teahouse',
    category: 'rumour',
    rarity: 'mortal',
    text: 'Steam hides half the faces around cracked pine tables. A one-eyed broker taps his porcelain lid thrice: "Coins buy bad liquor. Rumours buy empty vaults."',
    choices: [
      {
        id: 'pay_rumour',
        label: 'Slide fifteen spirit stones under his saucer',
        req: { minStones: 15 },
        outcomes: [
          {
            narrative: 'He whispers two names, a season, and a landmark before returning to his lukewarm brew.',
            stonesDelta: -15,
            items: [{ itemId: 'jade_slip_rumour', qty: 1 }],
            rumour: 'Older clans are secretly hoarding Foundation Elixirs ahead of a rumored sect war.',
          },
        ],
      },
      {
        id: 'listen_quietly',
        label: 'Nurse hot water and eavesdrop carefully',
        attrCheck: 'charisma',
        successChance: 0.65,
        outcomes: [
          {
            narrative: 'You catch snippets of a demonic scout spotted near Crimson Ash passes.',
            rumour: 'A scarred demonic elder was seen bargaining with Golden Abacus brokers.',
            daoDelta: 2,
          },
          {
            narrative: 'Only drunken boasting about village ghosts reaches your ears.',
            advanceDays: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_bandit_ambush',
    title: 'Arrow Across the Narrow Gorge',
    category: 'combat',
    rarity: 'mortal',
    regions: ['verdant_mist', 'shattered_sword', 'crimson_ash'],
    text: 'An iron-tipped shaft punches into the dust two steps ahead. Three men step from behind lichened boulders grinning over notched blades.',
    choices: [
      {
        id: 'fight_bandit',
        label: 'Meet their leader head-on',
        outcomes: [
          {
            narrative: 'You step into the gorge without blinking and force their captain forward.',
            triggerCombatEnemyId: 'mountain_bandit',
          },
        ],
      },
      {
        id: 'pay_pass',
        label: 'Toss twenty spirit stones into the mud',
        req: { minStones: 20 },
        outcomes: [
          {
            narrative: 'You keep your blood and memorize their faces for a colder season.',
            stonesDelta: -20,
            stabilityDelta: 4,
          },
        ],
      },
      {
        id: 'bluff_elder',
        label: 'Flare your aura and impersonate a sect scout',
        attrCheck: 'charisma',
        successChance: 0.52,
        outcomes: [
          {
            narrative: 'Their captain hesitates, curses his luck, and waves his gang back uphill.',
            fameDelta: 2,
            daoDelta: 2,
          },
          {
            narrative: 'The bluff fails—he laughs and lunges straight at your chest.',
            triggerCombatEnemyId: 'mountain_bandit',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_fallen_meteor',
    title: 'Smoking Iron Star',
    category: 'celestial',
    rarity: 'heaven',
    regions: ['shattered_sword', 'crimson_ash', 'azure_frost'],
    minRealm: 'meridian_forging',
    text: 'A glowing crater steams across scarred earth. Pale ore shards hiss beside a scorched silver tablet humming with cold celestial rhythm.',
    choices: [
      {
        id: 'mine_star',
        label: 'Harvest the cooling ore before rival sects notice',
        outcomes: [
          {
            narrative: 'You burn your knuckles prying heavy fragments loose—precious metal beyond ordinary veins.',
            hpDelta: -18,
            items: [
              { itemId: 'spirit_ore', qty: 3 },
              { itemId: 'thunder_copper', qty: 2 },
            ],
            daoDelta: 6,
          },
        ],
      },
      {
        id: 'wait_ambush',
        label: 'Hide downwind and ambush the first scavenger',
        attrCheck: 'agility',
        successChance: 0.6,
        outcomes: [
          {
            narrative: 'A careless cultist digs up the core for you; a swift strike claims both the ore and his pouch.',
            stonesDelta: 130,
            items: [{ itemId: 'thunder_copper', qty: 2 }, { itemId: 'spirit_stone_note', qty: 1 }],
            karmaDelta: -14,
          },
          {
            narrative: 'A sharp-eyed sword initiate spots your shadow and engages immediately.',
            triggerCombatEnemyId: 'iron_crane_duelist',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_wild_herb_patch',
    title: 'Hidden Dew-Terrace',
    category: 'inheritance',
    rarity: 'mortal',
    regions: ['verdant_mist', 'sunken_jade'],
    text: 'Behind tangled bamboo grows a damp shelf untouched by village sickles. Pale green blades sway softly around a single glowing stem.',
    choices: [
      {
        id: 'harvest_carefully',
        label: 'Cut gently at the root to preserve the patch',
        outcomes: [
          {
            narrative: 'You gather crisp herbs with clean dew intact—ideal for high-purity pills.',
            items: [
              { itemId: 'spirit_grass', qty: 3 },
              { itemId: 'marsh_lotus', qty: 1 },
            ],
            karmaDelta: 2,
          },
        ],
      },
      {
        id: 'rip_all',
        label: 'Tear every root loose before another finds it',
        outcomes: [
          {
            narrative: 'The shelf will sit barren for decades, but today the basket is yours.',
            items: [
              { itemId: 'spirit_grass', qty: 5 },
              { itemId: 'marsh_lotus', qty: 1 },
            ],
            karmaDelta: -3,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_alchemy_disaster',
    title: 'Smoking Cabin in the Pines',
    category: 'npc',
    rarity: 'spirit',
    text: 'Black smoke bursts from a bamboo shutter followed by a furious cough. A soot-faced alchemist stumbles out clutching an intact jade gourd.',
    choices: [
      {
        id: 'help_quench',
        label: 'Pour cool water and salvage the cracked furnace',
        outcomes: [
          {
            narrative: 'Grateful, the alchemist slips you two warm pills and explains why impatient heat ruins foundations.',
            items: [{ itemId: 'qi_pill_minor', qty: 2 }, { itemId: 'calming_tea', qty: 1 }],
            daoDelta: 4,
            karmaDelta: 6,
          },
        ],
      },
      {
        id: 'rob_coughing',
        label: 'Take the jade gourd while he is blinded by soot',
        outcomes: [
          {
            narrative: 'You vanish through the timber clutching warm pills and an angry man’s curses.',
            items: [{ itemId: 'qi_pill_jade', qty: 1 }, { itemId: 'blood_ginseng', qty: 1 }],
            karmaDelta: -14,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_immortal_remnant_gate',
    title: 'Half-Buried Celestial Archway',
    category: 'inheritance',
    rarity: 'immortal',
    unique: true,
    regions: ['obsidian_abyss', 'azure_frost'],
    minRealm: 'nascent_sovereign',
    text: 'Two leaning pillars of pale stone hover inches above shattered slate. Faint nine-petal carvings orbit the keystone like dying fireflies.',
    choices: [
      {
        id: 'enter_arch',
        label: 'Step through the seal and confront its echo',
        outcomes: [
          {
            narrative: 'The sky vanishes behind starlight. A calm stone phantom draws a pale sword in greeting.',
            setFlag: 'entered_celestial_arch',
            triggerCombatEnemyId: 'celestial_guardian',
          },
        ],
      },
      {
        id: 'absorb_residue',
        label: 'Draw ambient law-marks from the outer pillar',
        outcomes: [
          {
            narrative: 'Even a scrap of ancient decree pushes your understanding across centuries.',
            daoDelta: 38,
            items: [{ itemId: 'immortal_essence_stone', qty: 1 }],
            advanceDays: 45,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_auction_invite',
    title: 'Sealed Black-Lacquer Invitation',
    category: 'auction',
    rarity: 'spirit',
    text: 'A swift courier presses a waxed card bearing the Golden Abacus emblem into your palm before vanishing down the alley. "Grand lots open soon—bring stones, not excuses."',
    choices: [
      {
        id: 'keep_card',
        label: 'Pocket the invitation and note the market cycle',
        outcomes: [
          {
            narrative: 'Knowing when rare treasures surface lets you bid—or ambush the winning bidder after.',
            items: [{ itemId: 'spirit_stone_note', qty: 1 }],
            daoDelta: 2,
            rumour: 'Golden Abacus auction houses regularly open bidding for unidentified relics and manuals.',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_crimson_moon_omen',
    title: 'Blood-Stained Moonrise',
    category: 'celestial',
    rarity: 'heaven',
    text: 'The moon climbs swollen and copper-red above silent hills. Demonic Qi roars across every valley while timid mortals bolt their shutters.',
    choices: [
      {
        id: 'temper_resolve',
        label: 'Sit beneath the red glow and sharpen killer intent',
        outcomes: [
          {
            narrative: 'Heat courses through every meridian. Your cultivation surges fiercely, though your mind grows brittle.',
            qiProgressDelta: 36,
            stabilityDelta: -10,
            daoDelta: 8,
            advanceDays: 7,
          },
        ],
      },
      {
        id: 'seal_mind',
        label: 'Burn calm incense and guard your foundation',
        outcomes: [
          {
            narrative: 'When dawn breaks, rivals groan from deviation while your spirit stands glass-clear.',
            foundationDelta: 8,
            stabilityDelta: 15,
            daoDelta: 5,
            advanceDays: 7,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_skeleton_ledger',
    title: 'Shattered Caravan & Hidden Ledger',
    category: 'rumour',
    rarity: 'earth',
    regions: ['crimson_ash', 'shattered_sword'],
    text: 'Burnt timbers mark a wiped-out Golden Abacus wagon. Amid broken crates lies a leather-bound debt book sealed with brass hooks.',
    choices: [
      {
        id: 'read_ledger',
        label: 'Decode the debt list before moving on',
        outcomes: [
          {
            narrative: 'Secrets are often sharper than blades. You uncover blackmail tying regional elders to stolen veins.',
            items: [{ itemId: 'blood_contract_scroll', qty: 1 }],
            rumour: 'A merchant elder owes an enormous silent debt to the Night-Lantern Syndicate.',
            daoDelta: 6,
          },
        ],
      },
      {
        id: 'search_wreckage',
        label: 'Ignore the paper and dig through hot ash for coin',
        outcomes: [
          {
            narrative: 'You salvage intact spirit notes and heavy iron bars.',
            stonesDelta: 85,
            items: [{ itemId: 'spirit_ore', qty: 2 }],
          },
        ],
      },
    ],
  },
  {
    id: 'enc_beggar_immortal_test',
    title: 'The Laughing Lame Beggar',
    category: 'moral',
    rarity: 'heaven',
    text: 'A ragged man missing three fingers grins beside the city steps, holding out a cracked gourd. "Share a drop of warmth, young master, or kick me aside like the last seven elders?"',
    choices: [
      {
        id: 'share_wine',
        label: 'Share spirit wine or a calming pill without asking reward',
        req: { itemId: 'qi_pill_minor' },
        outcomes: [
          {
            narrative: 'The beggar drinks deeply, his cloudy eyes clearing for a single impossible instant. A warm jade bead drops into your sleeve before the doorway stands empty.',
            removeItemId: 'qi_pill_minor',
            items: [{ itemId: 'ancient_seal_fragment', qty: 1, unidentified: true }],
            daoDelta: 15,
            karmaDelta: 15,
          },
        ],
      },
      {
        id: 'ignore_beggar',
        label: 'Step cleanly around him without comment',
        outcomes: [
          {
            narrative: 'He only laughs softly, tapping his crutch against stone.',
            stabilityDelta: 2,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_rival_snatch_remnant',
    title: 'Warm Embers of a Looted Vault',
    category: 'inheritance',
    rarity: 'spirit',
    text: 'You pry open a sandstone slab—only to discover fresh footprints, smashed jars, and an empty pedestal bearing one hasty sword-mark. Someone beat you here by weeks.',
    choices: [
      {
        id: 'salvage_scraps',
        label: 'Search cracks for overlooked pills and inscriptions',
        outcomes: [
          {
            narrative: 'The hasty thief missed a single slip wedged behind the lantern and two dust-coated herbs.',
            items: [
              { itemId: 'spirit_grass', qty: 2 },
              { itemId: 'jade_slip_rumour', qty: 1 },
            ],
            daoDelta: 4,
            rumour: 'Another cultivator seized this inheritance first and headed toward higher spirit veins.',
          },
        ],
      },
    ],
  },
  {
    id: 'enc_wandering_smith',
    title: 'Roadside Anvil Under Thunder',
    category: 'npc',
    rarity: 'earth',
    regions: ['shattered_sword', 'crimson_ash'],
    text: 'A broad-shouldered smith hammers glowing iron during a light drizzle. "Bring cold ore and sixty stones, and I’ll temper your palm with a proper trick."',
    choices: [
      {
        id: 'pay_smith',
        label: 'Pay sixty stones and listen to his hammer cadence',
        req: { minStones: 60 },
        outcomes: [
          {
            narrative: 'Sparks dance between breath and steel. You leave understanding how artifacts breathe.',
            stonesDelta: -60,
            items: [{ itemId: 'manual_forge_slam', qty: 1 }],
            daoDelta: 8,
          },
        ],
      },
      {
        id: 'trade_ore',
        label: 'Gift two cold-iron ores for finished gear',
        req: { itemId: 'spirit_ore' },
        outcomes: [
          {
            narrative: 'He nods approvingly and tosses you a freshly oiled scale vest.',
            removeItemId: 'spirit_ore',
            items: [{ itemId: 'iron_scale_mail', qty: 1 }],
            karmaDelta: 4,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_soul_fog',
    title: 'Lanternless Soul Fog',
    category: 'trap',
    rarity: 'earth',
    regions: ['sunken_jade', 'obsidian_abyss'],
    text: 'Cold gray fog swallows every sound. Whispers using your mother’s voice urge you to sit down and rest until morning.',
    choices: [
      {
        id: 'bite_tongue',
        label: 'Bite your tongue and pierce the fog with clear spirit',
        attrCheck: 'spirit',
        successChance: 0.65,
        outcomes: [
          {
            narrative: 'Iron taste breaks the spell. You walk free carrying strange clarity.',
            daoDelta: 8,
            stabilityDelta: 10,
            items: [{ itemId: 'soul_lantern_petal', qty: 1 }],
          },
          {
            narrative: 'Voices cling to your chest, draining mental reserves before dawn frees you.',
            soulDelta: -25,
            stabilityDelta: -12,
          },
        ],
      },
      {
        id: 'burn_incense',
        label: 'Light soul incense to carve a safe path',
        req: { itemId: 'soul_incense' },
        outcomes: [
          {
            narrative: 'Violet smoke drives the fog backward and uncovers a forgotten pendant.',
            removeItemId: 'soul_incense',
            items: [{ itemId: 'soul_shield_jade', qty: 1 }],
            daoDelta: 6,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_iron_body_monk',
    title: 'The Barefoot Stone-Bearer',
    category: 'npc',
    rarity: 'earth',
    text: 'A silent cultivator hauls a boulder twice his height uphill without spending a wisp of Qi. Sweat steams off his scarred shoulders.',
    choices: [
      {
        id: 'spar_lightly',
        label: 'Ask to exchange three palms with no spirit Qi',
        outcomes: [
          {
            narrative: 'Your forearms throb for days, yet your skeleton settles denser than before.',
            hpDelta: -16,
            daoDelta: 9,
            items: [{ itemId: 'body_temper_paste', qty: 1 }],
          },
        ],
      },
      {
        id: 'carry_water',
        label: 'Bring him water and ask about endurance',
        outcomes: [
          {
            narrative: 'He nods once and tosses a battered hide manual before resuming his climb.',
            items: [{ itemId: 'iron_bone_pill', qty: 1 }],
            karmaDelta: 6,
            daoDelta: 4,
          },
        ],
      },
    ],
  },
  {
    id: 'enc_immortal_tea_whisper',
    title: 'Faint Scent of Epoch Brew',
    category: 'celestial',
    rarity: 'immortal',
    minRealm: 'core_condensation',
    text: 'A drifting cloud spills three cool drops tasting of autumn pine and forgotten empires. For a heartbeat, the weight of aging lifts entirely.',
    choices: [
      {
        id: 'catch_drops',
        label: 'Seal the celestial dew in jade before it evaporates',
        outcomes: [
          {
            narrative: 'You trap pure immortal clarity—priceless when your hair finally turns white.',
            items: [{ itemId: 'longevity_pill', qty: 1 }],
            lifespanDeltaYears: 10,
            daoDelta: 16,
          },
        ],
      },
    ],
  },
];

// Clean up any accidental undefined optional field in data object above
for (const enc of BASE_ENCOUNTERS) {
  for (const ch of enc.choices) {
    for (const out of ch.outcomes) {
      if ('factionRep2' in out) {
        delete (out as unknown as Record<string, unknown>)['factionRep2'];
      }
    }
  }
}

export const ENCOUNTERS: readonly EncounterDef[] = [...BASE_ENCOUNTERS, ...EXTRA_ENCOUNTERS];

export const ENCOUNTER_MAP: Record<string, EncounterDef> = Object.fromEntries(
  ENCOUNTERS.map((e) => [e.id, e]),
);
