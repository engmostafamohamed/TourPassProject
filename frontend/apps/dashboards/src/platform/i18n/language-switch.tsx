import { LANGUAGES, isLanguage } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

import { changeLanguage } from './i18n';

import styles from './language-switch.module.css';

/**
 * English or Arabic.
 *
 * A `<select>` and not two buttons: at two languages the difference is nothing, and at the
 * twenty-seven the prototype's catalogue holds it is the difference between a control and a wall
 * of flags. Each language is named **in itself**, so somebody can find their own on a page they
 * cannot read.
 */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();

  return (
    <label className={styles.wrapper}>
      {/* Visually hidden rather than absent: a select with no label is a box a screen reader
          announces as "combo box" and nothing else. */}
      <span className={styles.label}>{t('language.label')}</span>

      <select
        className={styles.select}
        value={i18n.language}
        onChange={(event) => {
          const chosen = event.target.value;
          if (isLanguage(chosen)) void changeLanguage(chosen);
        }}
      >
        {LANGUAGES.map((language) => (
          <option key={language} value={language}>
            {t(`language.${language}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
