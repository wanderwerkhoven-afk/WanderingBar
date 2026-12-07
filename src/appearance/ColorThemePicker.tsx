import {useState} from 'react';
import {Check} from 'lucide-react';
import {COLOR_THEMES,applyColorTheme,normalizeColorTheme,saveColorTheme,type ColorTheme} from './colorTheme';

const retroIds: ReadonlySet<ColorTheme> = new Set(['aperitivo', 'verde', 'copper', 'golden-hour']);
const themeGroups = [
  { id: 'retro', label: 'Retro', themes: COLOR_THEMES.filter(theme => retroIds.has(theme.id)) },
  { id: 'other', label: 'Overige thema’s', themes: COLOR_THEMES.filter(theme => !retroIds.has(theme.id)) },
];

export default function ColorThemePicker() {
  const [selected, setSelected] = useState(() => normalizeColorTheme(document.documentElement.dataset.barbackTheme));
  const [storageError, setStorageError] = useState(false);

  function choose(theme: ColorTheme) {
    applyColorTheme(theme);
    setSelected(theme);
    setStorageError(!saveColorTheme(theme));
  }

  return <section className="cloud-profile-card">
    <h2 id="barback-color-theme-title">Kleurthema</h2>
    <p id="barback-color-theme-description" className="bar-theme-help">Je keuze wordt onthouden op dit apparaat.</p>
    <div className="bar-theme-options" role="radiogroup" aria-labelledby="barback-color-theme-title" aria-describedby="barback-color-theme-description">
      {themeGroups.map(group => <div className="bar-theme-group" key={group.id} role="group" aria-labelledby={`bar-theme-group-${group.id}`}>
        <h3 id={`bar-theme-group-${group.id}`}>{group.label}</h3>
        {group.themes.map(theme => <label className="bar-theme-option" key={theme.id}>
          <input type="radio" name="barback-color-theme" value={theme.id} checked={selected === theme.id} onChange={() => choose(theme.id)}/>
          <span className="bar-theme-swatches" aria-hidden="true">
            {theme.swatches.map(color => <span key={color} style={{backgroundColor: color}}/>)}
          </span>
          <span className="bar-theme-copy"><strong>{theme.label}</strong><small>{theme.description}</small></span>
          <span className="bar-theme-check" aria-hidden="true">{selected === theme.id && <Check size={19}/>}</span>
        </label>)}
      </div>)}
    </div>
    {storageError && <p role="status">Het thema is aangepast, maar deze browser kan je keuze niet opslaan.</p>}
  </section>;
}
