import type { GameEngine } from '../core/gameState';
import { AUTOSAVE_SLOT, importSaveJson, listSaves } from '../core/save';
import { formatWorldDate } from '../core/time';
import type { DifficultyMode, PathId, PortraitConfig } from '../core/types';
import { PATHS } from '../data/paths';
import { defaultPortraitForBackground, PORTRAIT_OPTIONS, randomPortrait } from '../data/portraits';
import { formatRealmLabel } from '../data/realms';
import { BACKGROUNDS, CONSTITUTIONS, SPIRIT_ROOTS } from '../data/traits';
import { esc, h } from './helpers';
import { renderPortraitSvg } from './portraitGen';

export function renderMainMenu(
  engine: GameEngine,
  onStartCreation: () => void,
  onEnteredWorld: () => void,
): HTMLElement {
  const saves = listSaves();
  const hasAutosave = saves.some((s) => s.slot === AUTOSAVE_SLOT);

  const card = h('div', { className: 'menu-card' }, [
    h('div', { className: 'menu-emblem' }, ['LOTUS']),
    h('div', { className: 'menu-subtitle' }, ['Nine-Petal Infinite Continent · v0.3']),
    h('p', { className: 'menu-tagline' }, [
      'Begin as dust across a vast 144×144 world of 9 regions, 72 rival cultivators, ancient ruins, and unforgiving Heavenly Tribulations.',
    ]),
  ]);

  const actions = h('div', { className: 'menu-actions' });

  const newBtn = h('button', { className: 'btn btn-gold' }, ['Begin New Cultivation Journey']);
  newBtn.addEventListener('click', onStartCreation);
  actions.appendChild(newBtn);

  if (hasAutosave) {
    const autoMeta = saves.find((s) => s.slot === AUTOSAVE_SLOT)!;
    const contBtn = h('button', { className: 'btn btn-jade' }, [
      `Continue · ${autoMeta.name} (${formatRealmLabel(autoMeta.realm, autoMeta.substage)})`,
    ]);
    contBtn.addEventListener('click', () => {
      if (engine.loadSlot(AUTOSAVE_SLOT)) onEnteredWorld();
    });
    actions.appendChild(contBtn);
  }

  for (const meta of saves.filter((s) => s.slot !== AUTOSAVE_SLOT).slice(0, 3)) {
    const b = h('button', { className: 'btn' }, [
      `Load ${meta.slot.toUpperCase()}: ${meta.name} · ${formatWorldDate(meta.day)}`,
    ]);
    b.addEventListener('click', () => {
      if (engine.loadSlot(meta.slot)) onEnteredWorld();
    });
    actions.appendChild(b);
  }

  const importBtn = h('button', { className: 'btn btn-sm' }, ['Import Save File (JSON)']);
  const fileInput = h('input', { type: 'file', accept: '.json' });
  fileInput.style.display = 'none';
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    try {
      const txt = await f.text();
      const state = importSaveJson(txt);
      engine.loadStateDirect(state);
      onEnteredWorld();
    } catch (e) {
      alert(`Failed to import save: ${(e as Error).message}`);
    }
  });
  importBtn.addEventListener('click', () => fileInput.click());
  actions.appendChild(importBtn);
  actions.appendChild(fileInput);

  card.appendChild(actions);
  return h('div', { className: 'fullscreen-overlay' }, [card]);
}

export function renderCharacterCreation(
  engine: GameEngine,
  onCancel: () => void,
  onCreated: () => void,
): HTMLElement {
  let name = 'Shen Yuan';
  let gender: 'male' | 'female' = 'male';
  let difficulty: DifficultyMode = 'unforgiving';
  let skipTutorial = false;
  let backgroundId = BACKGROUNDS[0]!.id;
  let spiritRootId = SPIRIT_ROOTS[1]!.id;
  let constitutionId = CONSTITUTIONS[0]!.id;
  let primaryPath: PathId = BACKGROUNDS[0]!.preferredPath;
  let seedLabel = `LOTUS-${Math.floor(1000 + Math.random() * 9000)}`;
  let portrait: PortraitConfig = defaultPortraitForBackground(backgroundId, gender, primaryPath);

  const wrap = h('div', { className: 'fullscreen-overlay' });
  const card = h('div', { className: 'creation-card' });

  const rerender = () => {
    card.innerHTML = '';
    const back = h('button', { className: 'btn btn-sm' }, ['Back']);
    back.addEventListener('click', onCancel);
    card.appendChild(
      h('div', { className: 'row-flex', style: 'justify-content:space-between;' }, [
        h('h2', { className: 'modal-title', style: 'font-size:1.35em;' }, ['Forge Your Mortal Vessel']),
        back,
      ]),
    );

    // Custom Portrait Preview + Customization Panel
    const previewBox = h('div', { className: 'portrait-preview-wrap' });
    previewBox.innerHTML = renderPortraitSvg(portrait, { gender, path: primaryPath, realm: 'mortal', size: 120 });
    const randLook = h('button', { className: 'btn btn-sm spacer-top', style: 'width:100%;' }, ['Randomize Look']);
    randLook.addEventListener('click', () => {
      portrait = randomPortrait(gender);
      rerender();
    });
    previewBox.appendChild(randLook);

    const pControls = h('div', { className: 'creation-grid', style: 'flex:1;margin-top:0;' });
    const mkSel = (label: string, items: { label: string; value: string }[], curr: string, onChange: (v: string) => void) => {
      const sel = h('select', {}, items.map((it) => h('option', { value: it.value, selected: it.value === curr }, [it.label]))) as HTMLSelectElement;
      sel.addEventListener('change', () => { onChange(sel.value); rerender(); });
      return h('div', {}, [h('label', { className: 'field-label' }, [label]), sel]);
    };
    pControls.append(
      mkSel('Skin Tone', PORTRAIT_OPTIONS.skinTones, portrait.skinTone, (v) => { portrait.skinTone = v; }),
      mkSel('Hair Style', PORTRAIT_OPTIONS.hairStyles.map((l, i) => ({ label: l, value: String(i) })), String(portrait.hairStyle), (v) => { portrait.hairStyle = Number(v); }),
      mkSel('Hair Color', PORTRAIT_OPTIONS.hairColors, portrait.hairColor, (v) => { portrait.hairColor = v; }),
      mkSel('Eye Color', PORTRAIT_OPTIONS.eyeColors, portrait.eyeColor, (v) => { portrait.eyeColor = v; }),
      mkSel('Robe Style', PORTRAIT_OPTIONS.robeStyles.map((l, i) => ({ label: l, value: String(i) })), String(portrait.robeStyle), (v) => { portrait.robeStyle = Number(v); }),
      mkSel('Robe Color', PORTRAIT_OPTIONS.robeColors, portrait.robeColor, (v) => { portrait.robeColor = v; }),
      mkSel('Accessory', PORTRAIT_OPTIONS.accessories.map((l, i) => ({ label: l, value: String(i) })), String(portrait.accessory), (v) => { portrait.accessory = Number(v); }),
    );
    card.appendChild(h('div', { className: 'portrait-studio card spacer-top' }, [previewBox, pControls]));

    // Identity & Difficulty row
    const row = h('div', { className: 'creation-grid' });
    const nameInput = h('input', { type: 'text', value: name, placeholder: 'Daoist Name' }) as HTMLInputElement;
    nameInput.addEventListener('input', () => { name = nameInput.value; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['Name']), nameInput]));

    const genderSel = h('select', {}, [
      h('option', { value: 'male', selected: gender === 'male' }, ['Male']),
      h('option', { value: 'female', selected: gender === 'female' }, ['Female']),
    ]) as HTMLSelectElement;
    genderSel.addEventListener('change', () => {
      gender = genderSel.value as 'male' | 'female';
      portrait = defaultPortraitForBackground(backgroundId, gender, primaryPath);
      rerender();
    });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['Form']), genderSel]));

    const diffSel = h('select', {}, [
      h('option', { value: 'unforgiving', selected: difficulty === 'unforgiving' }, ['Unforgiving (Harsh Xianxia — Recommended)']),
      h('option', { value: 'standard', selected: difficulty === 'standard' }, ['Standard (Balanced)']),
    ]) as HTMLSelectElement;
    diffSel.addEventListener('change', () => { difficulty = diffSel.value as DifficultyMode; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['Difficulty']), diffSel]));

    const seedInput = h('input', { type: 'text', value: seedLabel }) as HTMLInputElement;
    seedInput.addEventListener('input', () => { seedLabel = seedInput.value; });
    row.appendChild(h('div', {}, [h('label', { className: 'field-label' }, ['World Seed']), seedInput]));
    card.appendChild(row);

    // Randomize talent button
    const rollRow = h('div', { className: 'row-flex spacer-top', style: 'justify-content:space-between;' });
    const rollBtn = h('button', { className: 'btn btn-sm' }, ['Roll Fate (Random Root & Body)']);
    rollBtn.addEventListener('click', () => {
      spiritRootId = SPIRIT_ROOTS[Math.floor(Math.random() * SPIRIT_ROOTS.length)]!.id;
      constitutionId = CONSTITUTIONS[Math.floor(Math.random() * CONSTITUTIONS.length)]!.id;
      rerender();
    });
    const tutLabel = h('label', { className: 'row-flex muted', style: 'cursor:pointer;' });
    const tutChk = h('input', { type: 'checkbox', checked: !skipTutorial }) as HTMLInputElement;
    tutChk.addEventListener('change', () => { skipTutorial = !tutChk.checked; });
    tutLabel.append(tutChk, 'Enable Interactive Opening Tutorial');
    rollRow.append(rollBtn, tutLabel);
    card.appendChild(rollRow);

    // Backgrounds
    card.appendChild(h('label', { className: 'field-label spacer-top' }, ['Origin / Background']));
    const bgGrid = h('div', { className: 'creation-grid' });
    for (const bg of BACKGROUNDS) {
      const el = h('button', {
        type: 'button',
        className: `choice-card ${bg.id === backgroundId ? 'selected' : ''}`,
      });
      el.innerHTML = `<div class="card-title">${esc(bg.name)}</div><div class="muted">${esc(bg.description)}</div><div class="muted" style="margin-top:4px;color:var(--jade-accent)">Path: ${esc(bg.preferredPath)} · Stones: ${bg.startingStones}</div>`;
      el.addEventListener('click', () => {
        backgroundId = bg.id;
        primaryPath = bg.preferredPath;
        portrait = defaultPortraitForBackground(backgroundId, gender, primaryPath);
        rerender();
      });
      bgGrid.appendChild(el);
    }
    card.appendChild(bgGrid);

    // Talents
    const talentRow = h('div', { className: 'creation-grid spacer-top' });
    const rootSel = h('select', {}, SPIRIT_ROOTS.map((r) =>
      h('option', { value: r.id, selected: r.id === spiritRootId }, [`${r.name} [${r.grade.toUpperCase()}] ×${r.cultivationMult}`]),
    )) as HTMLSelectElement;
    rootSel.addEventListener('change', () => { spiritRootId = rootSel.value; rerender(); });
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Spirit Root']),
      rootSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [SPIRIT_ROOTS.find((r) => r.id === spiritRootId)!.description]),
    ]));

    const consSel = h('select', {}, CONSTITUTIONS.map((c) =>
      h('option', { value: c.id, selected: c.id === constitutionId }, [`${c.name} [${c.grade.toUpperCase()}]`]),
    )) as HTMLSelectElement;
    consSel.addEventListener('change', () => { constitutionId = consSel.value; rerender(); });
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Constitution']),
      consSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [CONSTITUTIONS.find((c) => c.id === constitutionId)!.description]),
    ]));

    const pathSel = h('select', {}, PATHS.map((p) =>
      h('option', { value: p.id, selected: p.id === primaryPath }, [`${p.glyph} ${p.name} Path`]),
    )) as HTMLSelectElement;
    pathSel.addEventListener('change', () => { primaryPath = pathSel.value as PathId; rerender(); });
    talentRow.appendChild(h('div', {}, [
      h('label', { className: 'field-label' }, ['Primary Dao Path']),
      pathSel,
      h('div', { className: 'muted', style: 'margin-top:4px' }, [PATHS.find((p) => p.id === primaryPath)!.description]),
    ]));
    card.appendChild(talentRow);

    const startRow = h('div', { className: 'row-flex spacer-top', style: 'justify-content:flex-end;' });
    const startBtn = h('button', { className: 'btn btn-gold' }, ['Step Into the Nine-Petal Continent']);
    startBtn.addEventListener('click', () => {
      engine.newGame({
        name,
        gender,
        portrait: { ...portrait },
        difficulty,
        skipTutorial,
        backgroundId,
        spiritRootId,
        constitutionId,
        primaryPath,
        seedLabel,
      });
      onCreated();
    });
    startRow.appendChild(startBtn);
    card.appendChild(startRow);
  };

  rerender();
  wrap.appendChild(card);
  return wrap;
}
