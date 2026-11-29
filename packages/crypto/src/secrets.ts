// SPDX-FileCopyrightText: Contributeurs et contributrices de Quorum
// SPDX-License-Identifier: AGPL-3.0-or-later

// Chargement des clés maîtres depuis les secrets Docker (REQ-SEC-005, ADR-0004).
// Partie pure : la lecture des fichiers et l'environnement sont injectés par l'adaptateur (web, worker).
// Aucun message d'erreur ne contient le contenu d'un fichier ni la valeur d'une variable.

/** Dossier où Docker monte les secrets dans les conteneurs. */
export const DOSSIER_SECRETS = '/run/secrets';

/** Taille de la KEK : 32 octets (AES-256), soit 64 caractères hexadécimaux. */
const OCTETS_KEK = 32;

/** Variables interdites par leur nom exact, sans casse ; les `QUORUM_*` sont couvertes par la règle de `porteUneCle`. */
const VARIABLES_INTERDITES = new Set(['KEK', 'MASTER_KEY', 'ENCRYPTION_KEY']);

const MASQUE = '[CleMaitre masquée]';

/** Clé maître opaque : ses octets ne sortent que par `octets()`, jamais par un journal. */
export class CleMaitre {
  readonly #octets: Uint8Array;

  constructor(octets: Uint8Array) {
    if (octets.length !== OCTETS_KEK) throw new RangeError(`une clé maître fait ${OCTETS_KEK} octets`);
    this.#octets = Uint8Array.from(octets);
  }

  /** Copie des octets de la clé, à passer directement aux primitives cryptographiques. */
  octets(): Uint8Array {
    return Uint8Array.from(this.#octets);
  }

  toString(): string {
    return MASQUE;
  }

  toJSON(): string {
    return MASQUE;
  }

  [Symbol.for('nodejs.util.inspect.custom')](): string {
    return MASQUE;
  }
}

export interface ClesMaitres {
  /** Clé de chiffrement des clés (ADR-0004) ; la clé d'index aveugle en dérive. */
  kek: CleMaitre;
}

export interface SourcesCles {
  /** Lit un fichier en texte (UTF-8). Lève une erreur système (`code` : ENOENT, EACCES…) en cas d'échec. */
  lireFichier: (chemin: string) => string;
  /** Environnement du processus, pour refuser toute clé passée en variable. */
  env: Readonly<Record<string, string | undefined>>;
  /** Dossier des secrets ; `/run/secrets` par défaut. */
  dossier?: string;
}

export type CodeErreurCles =
  | 'variable-environnement'
  | 'fichier-absent'
  | 'fichier-illisible'
  | 'fichier-vide'
  | 'longueur'
  | 'non-hexadecimal';

/** Refus de démarrer : le message dit quoi corriger, sans jamais citer une clé. */
export class ErreurChargementCles extends Error {
  readonly code: CodeErreurCles;

  constructor(code: CodeErreurCles, message: string) {
    super(message);
    this.name = 'ErreurChargementCles';
    this.code = code;
  }
}

function porteUneCle(nom: string): boolean {
  const n = nom.toUpperCase();
  if (VARIABLES_INTERDITES.has(n)) return true;
  return n.startsWith('QUORUM_') && !n.endsWith('_FILE') && /KEY|KEK|SECRET/.test(n);
}

function verifierEnvironnement(env: SourcesCles['env']): void {
  const fautives = Object.keys(env).filter((nom) => env[nom] !== undefined && porteUneCle(nom));
  if (fautives.length === 0) return;
  throw new ErreurChargementCles(
    'variable-environnement',
    `une clé ne doit jamais passer par une variable d'environnement : retirez ${fautives.join(', ')}. ` +
      `Les clés sont lues uniquement dans les secrets Docker (${DOSSIER_SECRETS}).`,
  );
}

function lire(sources: SourcesCles, chemin: string): string {
  try {
    return sources.lireFichier(chemin);
  } catch (e) {
    // Seul le code système est repris : ni le message d'origine ni la cause ne sont propagés.
    const code = (e as { code?: unknown } | null | undefined)?.code;
    if (code === 'ENOENT') {
      throw new ErreurChargementCles(
        'fichier-absent',
        `secret absent : ${chemin}. Lancez ./docker/install.sh, qui le génère et le monte dans les conteneurs.`,
      );
    }
    const raison = typeof code === 'string' ? ` (${code})` : '';
    throw new ErreurChargementCles(
      'fichier-illisible',
      `secret illisible${raison} : ${chemin}. Vérifiez qu'il est lisible par le service.`,
    );
  }
}

function decoderHex(chemin: string, brut: string): Uint8Array {
  const texte = brut.replace(/\r?\n$/, '');
  const attendu = OCTETS_KEK * 2;
  if (texte.length === 0) {
    throw new ErreurChargementCles('fichier-vide', `secret vide : ${chemin}. Supprimez-le puis relancez ./docker/install.sh.`);
  }
  if (texte.length !== attendu) {
    throw new ErreurChargementCles(
      'longueur',
      `secret mal formé : ${chemin} contient ${texte.length} caractères, ${attendu} caractères hexadécimaux attendus.`,
    );
  }
  if (!/^[0-9a-fA-F]+$/.test(texte)) {
    throw new ErreurChargementCles(
      'non-hexadecimal',
      `secret mal formé : ${chemin} doit contenir uniquement des caractères hexadécimaux (0-9, a-f).`,
    );
  }
  return Uint8Array.from({ length: OCTETS_KEK }, (_, i) => Number.parseInt(texte.slice(2 * i, 2 * i + 2), 16));
}

/**
 * Charge les clés maîtres au démarrage. Lève `ErreurChargementCles` si une clé est passée
 * en variable d'environnement, ou si un secret est absent, illisible ou mal formé.
 */
export function chargerCles(sources: SourcesCles): ClesMaitres {
  verifierEnvironnement(sources.env);
  const chemin = `${sources.dossier ?? DOSSIER_SECRETS}/quorum_kek`;
  return { kek: new CleMaitre(decoderHex(chemin, lire(sources, chemin))) };
}
