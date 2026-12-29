import { translationKeyFor } from '@tourpass/api-client';
import { pickText } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';

import { type AdminProgramme, type AdminProgrammePhoto, conflictIn, savePhotos, uploadPhoto } from '../api';
import styles from './photos-form.module.css';

/**
 * The photographs of a programme (`UC-S03`, criterion 2).
 *
 * **Uploading fills the form; saving writes the row.** A file picked here goes straight to the
 * bucket and is on no programme until Save — which is `D65`'s "a whole form, not a patch" applied
 * to a gallery. An upload that appended by itself would bump the version under the three other
 * tabs this editor has open, and the person who then saved the basics would be refused for
 * something they did not do.
 *
 * **The order is the position.** Moving a photograph left or right *is* the reorder and removing
 * one *is* sending the list without it. Nothing here deletes a file: a city tile or a place card
 * may point at the same photograph, and one programme's save has no business blanking another
 * screen's picture.
 *
 * A photograph with no address renders as a slot rather than a broken image. That is the state
 * with no bucket configured (`TP-452`), which CI runs in and a developer can too, and listing it
 * is more use than hiding it.
 */
export function PhotosForm({
  programme,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [photos, setPhotos] = useState<AdminProgrammePhoto[]>([...programme.photos]);
  const [altEn, setAltEn] = useState('');
  const [altAr, setAltAr] = useState('');
  const [failure, setFailure] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setFailure(null);
    setSaved(false);
    setBusy(true);

    try {
      const stored = await uploadPhoto(programme.id, file, { en: altEn, ar: altAr });

      setPhotos((current) => [
        ...current,
        {
          mediaId: stored.mediaId,
          url: stored.url,
          alt: stored.alt,
          caption: null,
          width: stored.width,
          height: stored.height,
        },
      ]);
      setAltEn('');
      setAltAr('');
    } catch (error) {
      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setFailure(null);
    setSaved(false);
    setBusy(true);

    try {
      const version = await savePhotos(programme.id, programme.version, {
        photos: photos.map((photo) => ({ mediaId: photo.mediaId, caption: photo.caption })),
      });

      setSaved(true);
      onSaved(version);
    } catch (error) {
      const conflict = conflictIn(error);

      if (conflict) {
        onConflict(conflict.sentVersion, conflict.currentVersion);

        return;
      }

      setFailure(error);
    } finally {
      setBusy(false);
    }
  }

  function move(from: number, to: number) {
    setPhotos((current) => {
      if (to < 0 || to >= current.length) return current;

      const next = [...current];
      const [moved] = next.splice(from, 1);

      if (moved !== undefined) next.splice(to, 0, moved);

      return next;
    });
  }

  return (
    // Not a `<form>`: the upload and the save are two different submissions and a single form
    // would make Enter in the description box fire whichever happened to be first.
    <div className={styles.form}>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      {saved ? <p className={styles.saved}>{t('programmes.form.saved')}</p> : null}

      <div className={styles.upload}>
        <Field
          id="photo-alt-en"
          label={t('programmes.photos.altEn')}
          dir="ltr"
          hint={t('programmes.photos.altHint')}
          value={altEn}
          onChange={(event) => setAltEn(event.target.value)}
        />
        <Field
          id="photo-alt-ar"
          label={t('programmes.photos.altAr')}
          dir="rtl"
          value={altAr}
          onChange={(event) => setAltAr(event.target.value)}
        />
        <div>
          <label className={styles.label} htmlFor="photo-file">
            {t('programmes.photos.file')}
          </label>
          <input
            className={styles.file}
            id="photo-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy || altEn.trim() === ''}
            onChange={(event) => {
              const file = event.target.files?.[0];

              // Cleared so the same file can be picked again after a refusal — a file input
              // fires nothing when its value has not changed.
              event.target.value = '';

              if (file) void upload(file);
            }}
          />
          <p className={styles.hint}>{t('programmes.photos.fileHint', { megabytes: 12, edge: 1000 })}</p>
        </div>
      </div>

      {photos.length === 0 ? <p className={styles.empty}>{t('programmes.photos.empty')}</p> : null}

      <ul className={styles.gallery}>
        {photos.map((photo, index) => (
          <li key={photo.mediaId} className={styles.photo}>
            {photo.url === null ? (
              <p className={styles.missing}>{t('programmes.photos.noBucket')}</p>
            ) : (
              <img
                className={styles.thumb}
                src={photo.url}
                alt={photo.alt === null ? '' : pickText(photo.alt, language)}
                width={photo.width ?? undefined}
                height={photo.height ?? undefined}
                loading="lazy"
                decoding="async"
              />
            )}

            <Field
              id={`photo-${String(index)}-caption-en`}
              label={t('programmes.photos.captionEn')}
              dir="ltr"
              value={photo.caption?.en ?? ''}
              onChange={(event) => setCaption(index, 'en', event.target.value)}
            />
            <Field
              id={`photo-${String(index)}-caption-ar`}
              label={t('programmes.photos.captionAr')}
              dir="rtl"
              value={photo.caption?.ar ?? ''}
              onChange={(event) => setCaption(index, 'ar', event.target.value)}
            />

            <div className={styles.controls}>
              <Button
                type="button"
                variant="quiet"
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                {t('programmes.photos.moveEarlier')}
              </Button>
              <Button
                type="button"
                variant="quiet"
                disabled={index === photos.length - 1}
                onClick={() => move(index, index + 1)}
              >
                {t('programmes.photos.moveLater')}
              </Button>
              <Button
                type="button"
                variant="quiet"
                onClick={() => setPhotos((current) => current.filter((_, at) => at !== index))}
              >
                {t('programmes.photos.remove')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <div className={styles.actions}>
        <Button type="button" disabled={busy} onClick={() => void save()}>
          {t('programmes.form.save')}
        </Button>
      </div>
    </div>
  );

  function setCaption(index: number, half: 'en' | 'ar', value: string) {
    setPhotos((current) =>
      current.map((photo, at) =>
        at === index
          ? { ...photo, caption: { en: photo.caption?.en ?? '', ar: photo.caption?.ar ?? '', [half]: value } }
          : photo,
      ),
    );
  }
}
