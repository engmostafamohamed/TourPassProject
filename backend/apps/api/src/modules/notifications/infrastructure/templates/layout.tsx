import { Body, Container, Head, Hr, Html, Preview, Section, Text } from '@react-email/components';
import { directionOf, type Language } from '@tourpass/shared';
import type { ReactNode } from 'react';

/**
 * The shell every message wears.
 *
 * **`dir` and `lang` go on `<html>`**, not on a wrapper: an Arabic email has to mirror whole,
 * and a client that only reads the document element — which is most of them — ignores anything
 * lower down. The same rule the dashboards follow (`TP-272`).
 *
 * The styling is inline and the layout is one column. That is not minimalism: Outlook strips a
 * `<style>` block and understands no modern layout at all, so anything else would arrive as a
 * stack of unstyled paragraphs for a large share of readers. React Email's components emit the
 * table markup that survives it (`D29`).
 */

/**
 * Who the message is for.
 *
 * It exists for the footer alone, and the footer is a statement about **why this arrived** —
 * so a staff member reading a security alert must not be told they booked a trip. There is no
 * default: a ninth template has to say who it is written for, which is the one thing nobody
 * notices until the wrong line is in somebody's inbox.
 */
export type Audience = 'customer' | 'staff';

const FOOTER: Record<Audience, Record<Language, string>> = {
  customer: {
    en: 'TourPass · Egypt. You are receiving this because you booked with us.',
    ar: 'TourPass · مصر. وصلتك هذه الرسالة لأنك حجزت معنا.',
  },
  staff: {
    en: 'TourPass · Egypt. You are receiving this because you work on this account.',
    ar: 'TourPass · مصر. وصلتك هذه الرسالة لأنك من فريق العمل على هذا الحساب.',
  },
};

export function Layout({
  language,
  audience,
  preview,
  children,
}: {
  language: Language;
  /** Who is reading it. The footer says why the message arrived, and the two audiences differ. */
  audience: Audience;
  /** The line a client shows beside the subject. Unset, it shows the first words of the body. */
  preview: string;
  children: ReactNode;
}) {
  // `directionOf`, not `language === 'ar'`. Four of the prototype's 27 languages run right to
  // left (`D50`), so the comparison written at each site is the version that breaks on the fifth.
  const direction = directionOf(language);

  return (
    <Html lang={language} dir={direction}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, backgroundColor: '#f2f4f6', fontFamily: 'Arial, Helvetica, sans-serif' }}>
        <Container
          style={{
            maxWidth: '560px',
            margin: '0 auto',
            padding: '32px 28px',
            backgroundColor: '#ffffff',
          }}
        >
          <Text style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#1c2436' }}>TourPass</Text>
          <Hr style={{ margin: '20px 0', borderColor: '#e6e8ec' }} />
          <Section style={{ textAlign: direction === 'rtl' ? 'right' : 'left' }}>{children}</Section>
          <Hr style={{ margin: '24px 0 16px', borderColor: '#e6e8ec' }} />
          <Text style={{ margin: 0, fontSize: '12px', lineHeight: '18px', color: '#8a9099' }}>
            {FOOTER[audience][language]}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

/** A heading, one per message. Its own component so the six cannot style it six ways. */
export function Title({ children }: { children: ReactNode }) {
  return (
    <Text style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 700, color: '#1c2436' }}>
      {children}
    </Text>
  );
}

/** A paragraph. */
export function Para({ children }: { children: ReactNode }) {
  return (
    <Text style={{ margin: '0 0 12px', fontSize: '15px', lineHeight: '24px', color: '#1c2436' }}>
      {children}
    </Text>
  );
}

/**
 * The one thing to do next.
 *
 * An `<a>` styled as a block rather than React Email's `<Button>`: a button that does not render
 * leaves nothing to click, and a plain link always renders. The address is also repeated in the
 * text part, because a client that blocks HTML shows only that.
 */
export function Action({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Text style={{ margin: '20px 0 0' }}>
      <a
        href={href}
        style={{
          display: 'inline-block',
          padding: '12px 22px',
          backgroundColor: '#1c2436',
          color: '#ffffff',
          fontSize: '15px',
          fontWeight: 700,
          textDecoration: 'none',
        }}
      >
        {children}
      </a>
    </Text>
  );
}

/** A reference, an amount, a date — a short list of facts under the paragraph. */
export function Facts({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <Section style={{ margin: '16px 0 0' }}>
      {rows.map(([label, value]) => (
        <Text key={label} style={{ margin: '0 0 6px', fontSize: '14px', color: '#5d6473' }}>
          {label}: <strong style={{ color: '#1c2436' }}>{value}</strong>
        </Text>
      ))}
    </Section>
  );
}
