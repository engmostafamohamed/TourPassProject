import styles from './contact-details.module.css';

/** How to reach the team, as `GET /settings` publishes it. Any one of them may be empty. */
export interface ContactWays {
  email: string;
  phone: string;
  address: string;
  whatsapp: string;
}

/**
 * The other ways to reach the team, beside the form (`UC-W08`).
 *
 * **A row that has nothing in it is not drawn.** The four values are settings rows, so a business
 * with no WhatsApp number — or one that has not filled its address in yet — gets a shorter list
 * rather than a heading over an empty line, which reads as something that failed to load.
 *
 * The labels come from the catalogue and the values from the API: a label is interface and a
 * telephone number is the business's own data (`D70`).
 */
export function ContactDetails({
  ways,
  labels,
}: {
  ways: ContactWays;
  labels: { email: string; phone: string; address: string };
}) {
  const waHref = whatsappHref(ways.whatsapp);

  return (
    <dl className={styles.ways}>
      <Way label={labels.email} value={ways.email} href={ways.email === '' ? null : `mailto:${ways.email}`} />
      <Way
        label={labels.phone}
        value={ways.phone}
        href={ways.phone === '' ? null : `tel:${bareNumber(ways.phone)}`}
      />
      {/* An address runs in the language of the page, so it takes no `dir` of its own. */}
      <Way label={labels.address} value={ways.address} href={null} plain />
      {/* Not translated, and deliberately: WhatsApp writes its own name the same way everywhere. */}
      <Way label="WhatsApp" value={ways.whatsapp} href={waHref} />
    </dl>
  );
}

/**
 * One row: the label above, the value under it, linked where there is somewhere to go.
 *
 * `dir="ltr"` on everything but the address, because an address or a number written left to right
 * inside an Arabic paragraph is reordered by the browser — `+20 100 123 4567` reads as
 * `4567 123 100 20+` — which is the defect `TP-39` found on the booking form.
 */
function Way({
  label,
  value,
  href,
  plain = false,
}: {
  label: string;
  value: string;
  href: string | null;
  plain?: boolean;
}) {
  if (value === '') return null;

  return (
    <div className={styles.way}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>
        {href === null ? (
          <span dir={plain ? undefined : 'ltr'} className={styles.text}>
            {value}
          </span>
        ) : (
          <a
            href={href}
            className={styles.link}
            dir={plain ? undefined : 'ltr'}
            {...(href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {value}
          </a>
        )}
      </dd>
    </div>
  );
}

/** Just the digits and the plus, which is what both `tel:` and `wa.me` want. */
function bareNumber(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

/**
 * The prototype's own `ctWaHref`: `wa.me` with the number stripped of everything but its digits.
 *
 * It is built here rather than published by the API, because it is not a fact about the business —
 * it is how one particular website happens to open a chat, and the day that address changes it is
 * a line in this file rather than a settings row nobody remembers is there.
 */
function whatsappHref(whatsapp: string): string | null {
  const digits = bareNumber(whatsapp).replace(/\+/g, '');

  return digits === '' ? null : `https://wa.me/${digits}`;
}
