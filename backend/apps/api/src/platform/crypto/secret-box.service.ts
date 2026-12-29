import { Injectable } from '@nestjs/common';

import { ConfigService } from '../config/config.service.js';
import { decryptSecret, encryptSecret, readSecretKey } from './secret-box.js';

/**
 * The encryption key, read once, and the two things anybody does with it.
 *
 * **It is not inert when the key is missing**, which is the opposite of how the bucket and the
 * mail transport behave (`TP-452`, `D15`). Those two switch a feature off and say so; a secret
 * store that quietly switched off would either store a TOTP secret in the clear or sign somebody
 * in without the code it could not check. Both are worse than a 500, so every method throws and
 * the message names the variable.
 *
 * Nothing in CI configures a key, and nothing in CI has 2FA on, so the suite runs in exactly the
 * state a fresh clone is in.
 */
@Injectable()
export class SecretBox {
  constructor(private readonly config: ConfigService) {}

  /** True when this server can read and write secrets at all. */
  get configured(): boolean {
    return this.config.secretEncryptionKey !== undefined;
  }

  encrypt(plaintext: string): string {
    return encryptSecret(plaintext, this.key());
  }

  decrypt(stored: string): string {
    return decryptSecret(stored, this.key());
  }

  private key(): Buffer {
    const value = this.config.secretEncryptionKey;
    if (value === undefined) {
      throw new Error(
        'SECRET_ENCRYPTION_KEY is not set, so this server cannot read or write an encrypted secret.',
      );
    }
    return readSecretKey(value);
  }
}
