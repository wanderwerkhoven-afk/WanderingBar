import {useState} from 'react';
import {Check} from 'lucide-react';
import {COLOR_THEMES,applyColorTheme,normalizeColorTheme,saveColorTheme,type ColorTheme} from './colorTheme';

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
      {COLOR_THEMES.map(theme => <label className="bar-theme-option" key={theme.id}>
        <input type="radio" name="barback-color-theme" value={theme.id} checked={selected === theme.id} onChange={() => choose(theme.id)}/>
        <span className="bar-theme-swatches" aria-hidden="true">
          {theme.swatches.map(color => <span key={color} style={{backgroundColor: color}}/>)}
        </span>
        <span className="bar-theme-copy"><strong>{theme.label}</strong><small>{theme.description}</small></span>
        <span className="bar-theme-check" aria-hidden="true">{selected === theme.id && <Check size={19}/>}</span>
      </label>)}
    </div>
    {storageError && <p role="status">Het thema is aangepast, maar deze browser kan je keuze niet opslaan.</p>}
  </section>;
}
