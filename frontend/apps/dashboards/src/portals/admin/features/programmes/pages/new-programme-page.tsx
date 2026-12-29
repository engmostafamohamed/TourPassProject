import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useNavigate } from 'react-router';

import type { ProgrammesData } from '../api';
import { NewProgrammeForm } from '../components/new-programme-form';
import { programmePathFor, PROGRAMMES_PATH } from '../paths';
import styles from './new-programme-page.module.css';

/**
 * Starting a programme (`UC-S02` criterion 1).
 *
 * It opens the editor the moment the draft exists, with `replace`: the wizard is a step and not a
 * place, so the browser's back button should go to the catalogue and not to a form that would
 * create a second draft if it were sent again.
 *
 * It shares the catalogue's loader rather than having one of its own, because all it needs is the
 * list of kinds — and the catalogue is the page it is reached from, so the answer is already warm.
 */
export function NewProgrammePage() {
  const { t } = useTranslation();
  const { types } = useLoaderData<ProgrammesData>();
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{t('programmes.new.title')}</h1>
        <Link to={PROGRAMMES_PATH}>{t('programmes.backToList')}</Link>
      </div>

      <NewProgrammeForm
        types={types}
        onCreated={(id) => void navigate(programmePathFor(id), { replace: true })}
      />
    </div>
  );
}
