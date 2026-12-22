'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { rememberCurrency, type PublicCurrency } from '@/core/lib/currency-choice';
import styles from './currency-switcher.module.css';

/**
 * Which currency prices are shown in.
 *
 * **It draws nothing while one currency is enabled**, which is `UC-W07`'s second acceptance
 * criterion and the launch state (`D26`). A switch with one option is not a choice; it is a
 * control that teaches a visitor the site has currencies and then refuses to change them.
 * Enabling a second one is a settings row, and the switch appears on the next page load with no
 * deploy — which is the third criterion.
 *
 * Buttons rather than links: the currency is not part of the address. Putting it there would
 * give every page two URLs with the same content, and a price list is not a different page.
 *
 * `router.refresh()` rather than a reload: the prices are rendered on the server from the
 * cookie, so the server has to price the page again — the browser holds no rate and could not
 * convert anything if it wanted to (`D7`).
 */
export function CurrencySwitcher({ currencies, active }: { currencies: PublicCurrency[]; active: string }) {
  const locale = useLocale();
  const t = useTranslations('prefs');
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (currencies.length < 2) return null;

  function choose(code: string): void {
    rememberCurrency(code);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className={styles.group} role="group" aria-label={t('currency')} aria-busy={pending}>
      {currencies.map((currency) => (
        <button
          key={currency.code}
          type="button"
          onClick={() => {
            choose(currency.code);
          }}
          aria-pressed={currency.code === active}
          // The code in English (`USD`), the name in Arabic (`دولار أمريكي`) — the prototype's
          // own choice, and the right one: a code is read the same in both scripts while a name
          // in the wrong script is a word to decipher.
          className={currency.code === active ? styles.on : styles.off}
        >
          {locale === 'ar' ? currency.name.ar : currency.code}
        </button>
      ))}
    </div>
  );
}
