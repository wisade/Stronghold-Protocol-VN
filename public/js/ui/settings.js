// Player settings (BGM/SFX volume, mute, damage numbers, render quality, personal cheats): a tiny observable store
// persisted in localStorage (`sp.pref.settings`), applied
// to the audio manager on every change, plus the settings modal.

import { useState } from '../../vendor/hooks.module.js';
import { html, Modal, Button, Icon, MicroLabel } from './components.js';
import { createStore, useStore, loadPref, savePref } from '../store.js';
import { useData, getBond } from '../data.js';
import { sanitizeSettings, resetCheatSettings } from './gameLogic.js';
import { audio } from '../audio.js';
import { openGuide } from './guide.js';
import { detectFeatures } from './device.js';
import { T, TC } from '../i18n.js';
/** Settings store: regular preferences persist; cheat settings reset on every app start. */
const initialSettings = resetCheatSettings(loadPref('settings', null));
export const settingsStore = createStore(initialSettings);
savePref('settings', initialSettings);

settingsStore.subscribe((s) => {
  savePref('settings', resetCheatSettings(s));
  audio.setVolumes(s);
});
audio.setVolumes(settingsStore.get());

/** @param {Partial<ReturnType<typeof sanitizeSettings>>} patch */
export function updateSettings(patch) {
  settingsStore.set(sanitizeSettings({ ...settingsStore.get(), ...patch }));
}

/** Preact hook: current settings. */
export const useSettings = () => useStore((s) => s, Object.is, settingsStore);

function Slider({ label, micro, value, onInput, icon }) {
  const pct = Math.round(value * 100);
  return html`<label class="set-row">
    <span class="set-row__label"><${Icon} name=${icon} />${label}<${MicroLabel}>${micro}<//></span>
    <input class="set-range" type="range" min="0" max="100" step="5" value=${pct} style=${`--pct:${pct}%`}
      onInput=${(e) => onInput(Number(e.currentTarget.value) / 100)} />
    <span class="set-row__val num">${pct}</span>
  </label>`;
}

function Toggle({ label, micro, value, onChange }) {
  return html`<div class="set-row">
    <span class="set-row__label">${label}<${MicroLabel}>${micro}<//></span>
    <button type="button" class=${`set-toggle${value ? ' is-on' : ''}`} role="switch" aria-checked=${value ? 'true' : 'false'}
      onClick=${() => onChange(!value)}><i></i><span>${value ? T('开启') : TC('toggle', '关闭')}</span></button>
  </div>`;
}

/** One bond on the field. The view values already include the server's override, so no second source of truth. */
function BondOverrideRow({ entry, override, onChange, onReset }) {
  const name = getBond(entry.bondId)?.name || entry.bondId;
  const layers = override ? override.layers : 0;
  return html`<div class="set-bond">
    <span class="set-bond__name" title=${entry.bondId}>${name}${entry.off ? html`<em>${T('本局禁用')}</em>` : null}</span>
    <label class="set-bond__layers">${T('层数')}
      <input type="number" min="0" max="99999" step="1" value=${layers}
        onChange=${(e) => onChange({ layers: Math.max(0, Math.min(99999, Math.floor(Number(e.currentTarget.value) || 0))) })} />
    </label>
    ${override ? html`<button type="button" class="set-bond__reset" onClick=${() => onReset(entry.bondId)}>${T('重置')}</button>` : html`<span></span>`}
  </div>`;
}

const QUALITY = [['high', T('高')], ['medium', T('中')], ['low', T('低')]];

/**
 * Settings modal.
 * @param {{ open: boolean, onClose: Function }} props
 */
export function SettingsModal({ open, onClose }) {
  const s = useSettings();
  const [tested, setTested] = useState(false);
  const [touchUi] = useState(() => detectFeatures().coarse && !detectFeatures().fine);
  useData('bonds');
  const inMatch = useStore((st) => !!st.match?.public);
  const bondsJson = useStore((st) => {
    return JSON.stringify(st.match?.private?.bonds || []);
  });
  const bonds = bondsJson ? JSON.parse(bondsJson) : [];
  return html`<${Modal} open=${open} onClose=${onClose} title=${T('设置')} micro="SETTINGS" width="7.4rem"
    actions=${html`<${Button} variant="secondary" icon="book" class="set-guide" onClick=${() => openGuide(0)}>${T('玩法说明')}<//>
      <${Button} variant="primary" icon="check" onClick=${onClose}>${T('完成')}<//>`}>
    <div class="set-list">
      <${Slider} label=${T('背景音乐')} micro="BGM" icon="play" value=${s.bgm} onInput=${(v) => updateSettings({ bgm: v })} />
      <${Slider} label=${T('音效')} micro="SFX" icon="signal" value=${s.sfx}
        onInput=${(v) => { updateSettings({ sfx: v }); if (!tested) { setTested(true); setTimeout(() => setTested(false), 400); audio.sfx('click'); } }} />
      <${Toggle} label=${T('静音')} micro="MUTE" value=${s.muted} onChange=${(v) => updateSettings({ muted: v })} />
      <${Toggle} label=${T('显示伤害数字')} micro="DAMAGE NUMBERS" value=${s.damageNumbers} onChange=${(v) => updateSettings({ damageNumbers: v })} />
      <${Toggle} label=${T('作弊开关')} micro="CHEATS" value=${s.cheatOn}
        onChange=${(v) => updateSettings({ cheatOn: v })} />
      ${s.cheatOn ? html`
        <${Toggle} label=${T('无限制堆叠')} micro="UNLIMITED STACK"
          value=${s.unlimitedStack}
          onChange=${(v) => updateSettings({ unlimitedStack: v })} />
        <p class="set-hint">${T('开启后仅对你生效：盟约层数最高可设为 99999。')}</p>
        <${Toggle} label=${T('无限资金')} micro="UNLIMITED FUNDS" value=${s.unlimitedFunds}
          onChange=${(v) => updateSettings({ unlimitedFunds: v })} />
        ${s.unlimitedFunds ? html`<p class="set-hint">${T('你的购买、刷新与升级不消耗资金。')}</p>` : null}
        <${Toggle} label=${T('无限部署')} micro="UNLIMITED DEPLOY" value=${s.unlimitedDeploy}
          onChange=${(v) => updateSettings({ unlimitedDeploy: v })} />
        ${s.unlimitedDeploy ? html`<p class="set-hint">${T('你的部署数量与位置限制均取消。')}</p>` : null}
        ${inMatch ? html`
          <div class="set-bond-head">${T('盟约设置')}<${MicroLabel}>BONDS<//></div>
          ${bonds.length
            ? bonds.map((b) => html`<${BondOverrideRow} key=${b.bondId} entry=${b} override=${s.bondOverrides?.[b.bondId]}
                onChange=${(patch) => updateSettings({ bondOverrides: { ...s.bondOverrides, [b.bondId]: patch } })}
                onReset=${(id) => { const next = { ...s.bondOverrides }; delete next[id]; updateSettings({ bondOverrides: next }); }} />`)
            : html`<p class="set-hint">${T('无在场盟约')}</p>`}
          <p class="set-hint">${T('仅调整你自己的盟约层数；激活仍由在场干员数量决定。')}</p>
        ` : null}
      ` : null}
      <div class="set-row">
        <span class="set-row__label">${T('画面质量')}<${MicroLabel}>QUALITY<//></span>
        <div class="set-seg" role="radiogroup">
          ${QUALITY.map(([id, label]) => html`<button key=${id} type="button" role="radio" aria-checked=${s.quality === id ? 'true' : 'false'}
            class=${s.quality === id ? 'is-on' : ''} onClick=${() => updateSettings({ quality: id })}>${label}</button>`)}
        </div>
      </div>
      ${touchUi
        ? html`<p class="set-hint">${T('触屏操作：点击单位选中（撤退 / 出售）· 长按单位或卡牌查看详情 · 拖动部署后滑动选择朝向')}</p>` // i18n-ok (next line): Space / Esc are key names
        : html`<p class="set-hint">${T('快捷键：')} <kbd>R</kbd> ${T('刷新 ·')} <kbd>F</kbd> ${T('冻结 ·')} <kbd>D</kbd> ${T('升级 ·')} <kbd>Q</kbd> ${T('撤退选中干员 ·')} <kbd>X</kbd> ${T('出售选中干员 ·')} <kbd>Space</kbd> ${T('准备就绪 ·')} <kbd>Esc</kbd> ${T('关闭弹窗 · 右键查看详情')}</p>`}
    </div>
  <//>`;
}
