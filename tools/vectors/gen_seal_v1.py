#!/usr/bin/env python3
"""Générateur des vecteurs de test du profil de scellement v1.

Implémentation indépendante de docs/spec/seal-format.md (§1 à §7), en Python et
bibliothèque standard seule : elle ne partage aucun code avec le TypeScript.

    python3 tools/vectors/gen_seal_v1.py          écrit test-vectors/seal/v1/*.json
    python3 tools/vectors/gen_seal_v1.py --check  échoue si un fichier diffère à l'octet près

Toutes les entrées sont figées ici (sels compris) : régénérer donne des fichiers identiques.
"""

import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "test-vectors" / "seal" / "v1"
SPEC = "docs/spec/seal-format.md (profil v1, release candidate)"
MAX_INT = 2**53 - 1
NAME = re.compile(r"[a-z][a-z0-9_]{0,62}")


class Refus(ValueError):
    """Valeur hors du sous-ensemble v1 : canon la refuse."""


# --- §2 : canon, JCS restreint au sous-ensemble v1 --------------------------------


def _chaine(s):
    for c in s:
        if 0xD800 <= ord(c) <= 0xDFFF:
            raise Refus("surrogate isolé")
    if not unicodedata.is_normalized("NFC", s):
        raise Refus("chaîne non NFC")
    out = ['"']
    for c in s:
        o = ord(c)
        if c == '"':
            out.append('\\"')
        elif c == "\\":
            out.append("\\\\")
        elif c == "\b":
            out.append("\\b")
        elif c == "\t":
            out.append("\\t")
        elif c == "\n":
            out.append("\\n")
        elif c == "\f":
            out.append("\\f")
        elif c == "\r":
            out.append("\\r")
        elif o < 0x20:
            out.append("\\u%04x" % o)
        else:
            out.append(c)
    out.append('"')
    return "".join(out)


def _texte(v):
    if v is None:
        return "null"
    if v is True:
        return "true"
    if v is False:
        return "false"
    if isinstance(v, int):
        if not -MAX_INT <= v <= MAX_INT:
            raise Refus("entier hors de ±(2^53−1)")
        return str(v)
    if isinstance(v, float):
        raise Refus("nombre non entier")
    if isinstance(v, str):
        return _chaine(v)
    if isinstance(v, list):
        return "[" + ",".join(_texte(x) for x in v) + "]"
    if isinstance(v, dict):
        for k in v:
            if not NAME.fullmatch(k):
                raise Refus("nom de membre hors de [a-z][a-z0-9_]{0,62}")
        # Noms ASCII : l'ordre des unités UTF-16 est celui des octets.
        return "{" + ",".join(_chaine(k) + ":" + _texte(v[k]) for k in sorted(v)) + "}"
    raise Refus("type non pris en charge")


def canon(v):
    return _texte(v).encode("utf-8")


# --- §1 et §6 : empreintes ----------------------------------------------------------


def H(b):
    return hashlib.sha256(b).digest()


def DS(etiquette):
    return etiquette.encode("utf-8") + b"\x00"


def commit(sel, sensibles):
    if not sensibles:
        return None
    return H(DS("quorum.commit.v1") + sel + canon(sensibles)).hex()


def genese(chain_id):
    return H(DS("quorum.genesis.v1") + chain_id.encode("utf-8")).hex()


def objet_scelle(profile, row, n, clair, k, prev):
    return {"type": "quorum.seal", "profile": profile, "row": row, "n": n,
            "clear": clair, "commit": k, "prev": prev}


# --- §7 : Merkle RFC 6962 / RFC 9162 ------------------------------------------------


def _k(n):
    k = 1
    while k * 2 < n:
        k *= 2
    return k


def mth(feuilles):
    """feuilles : liste d'octets (données de feuille, pas encore préfixées)."""
    if len(feuilles) == 1:
        return H(b"\x00" + feuilles[0])
    k = _k(len(feuilles))
    return H(b"\x01" + mth(feuilles[:k]) + mth(feuilles[k:]))


def chemin(m, feuilles):
    """PATH(m, D[n]) de RFC 9162 §2.1.3.1."""
    if len(feuilles) == 1:
        return []
    k = _k(len(feuilles))
    if m < k:
        return chemin(m, feuilles[:k]) + [mth(feuilles[k:])]
    return chemin(m - k, feuilles[k:]) + [mth(feuilles[:k])]


# --- §2 : validateurs de types portés par les profils -------------------------------

DECIMAL = re.compile(r"0|-?[1-9][0-9]*(\.[0-9]*[1-9])?|-?0\.[0-9]*[1-9]")
HORODATAGE = re.compile(r"([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})\.[0-9]{3}Z")
UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
UUID4 = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")
HEX = re.compile(r"([0-9a-f]{2})*")


def horodatage_valide(s):
    m = HORODATAGE.fullmatch(s)
    if not m:
        return False
    a, mo, j, h, mi, se = (int(x) for x in m.groups())
    bissextile = a % 4 == 0 and (a % 100 != 0 or a % 400 == 0)
    jours = [31, 29 if bissextile else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    return 1 <= mo <= 12 and 1 <= j <= jours[mo - 1] and h <= 23 and mi <= 59 and se <= 59


VALIDATEURS = {
    "decimal": lambda s: bool(DECIMAL.fullmatch(s)),
    "timestamp": horodatage_valide,
    "uuid": lambda s: bool(UUID.fullmatch(s)),
    "uuid_v4": lambda s: bool(UUID4.fullmatch(s)),
    "hex": lambda s: bool(HEX.fullmatch(s)),
}

# --- Auto-contrôles contre des références externes ----------------------------------


def auto_controles():
    # RFC 8785 §3.2.2.2 : sérialisation des chaînes.
    entree = "\u20ac$\u000f\u000aA'\u0042\u0022\u005c\\\"/"
    attendu = '"€$\\u000f\\nA\'B\\"\\\\\\\\\\"/"'
    assert _chaine(entree) == attendu, "RFC 8785 : chaîne"
    # RFC 6962 : racines de référence du jeu de test de Certificate Transparency.
    donnees = [bytes.fromhex(x) for x in
               ["", "00", "10", "2021", "3031", "40414243", "5051525354555657",
                "606162636465666768696a6b6c6d6e6f"]]
    racines = [
        "6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d",
        "fac54203e7cc696cf0dfcb42c92a1d9dbaf70ad9e621f4bd8d98662f00e3c125",
        "aeb6bcfe274b70a14fb067a5e5578264db0fa9b51af5e0ba159158f329e06e77",
        "d37ee418976dd95753c1c73862b9398fa2a2cf9b4ff0fdfe8b30cd95209614b7",
        "4e3bbb1f7b478dcfe71fb631631519a3bca12c9aefca1612bfce4c13a86264d4",
        "76e67dadbcdf1e10e1b74ddc608abd2f98dfb16fbce75277b5232a127f2087ef",
        "ddb89be403809e325750d3d263cd78929c2942b7942a34b77e122c9594a74c8c",
        "5dc9da79a70659a9ad559cb701ded9a2ab9d823aad2f4960cfe370eff4604328",
    ]
    for i, r in enumerate(racines):
        assert mth(donnees[: i + 1]).hex() == r, "RFC 6962 : racine à %d feuilles" % (i + 1)


# --- Entrées figées -----------------------------------------------------------------

CANON = [
    ("objet vide", {}),
    ("tableau vide", []),
    ("chaîne vide", ""),
    ("littéraux", [None, True, False]),
    ("entiers limites", [0, -1, 1, MAX_INT, -MAX_INT]),
    ("ordre des noms", {"b": 1, "a_b": 2, "a0": 3, "aa": 4, "a": 5, "z9": 6}),
    ("imbrication", {"z": {"y": [{"b": [], "a": {}}]}, "a": [[[]]]}),
    ("échappements de contrôle", "\u0000\u0001\b\t\n\u000b\f\r\u001f\u007f"),
    ("guillemet, barre oblique inverse, barre oblique", "\"\\/"),
    ("U+2028 et U+2029 restent littéraux", "a\u2028b\u2029c"),
    ("hors BMP", "vote \U0001F5F3\uFE0F \U0001F600"),
    ("NFC composé", "Hélène Œ ß"),
    ("CJK et arabe", "会議 اجتماع"),
]

INVALIDES = [
    ("nombre non entier", 1.5),
    ("nombre non entier imbriqué", {"a": [0.1]}),
    ("entier au-delà de 2^53−1", MAX_INT + 1),
    ("entier en deçà de −(2^53−1)", -MAX_INT - 1),
    ("très grand nombre", 1e300),
    ("surrogate haut isolé", "a\ud800b"),
    ("surrogate bas isolé", "\udc00"),
    ("surrogate isolé dans un nom de membre", {"a\ud800": 1}),
    ("chaîne NFD", "He\u0301le\u0300ne"),
    ("chaîne NFD imbriquée", {"nom": ["Ame\u0301lie"]}),
    ("nom de membre en majuscule", {"A": 1}),
    ("nom de membre commençant par un chiffre", {"1a": 1}),
    ("nom de membre commençant par _", {"_a": 1}),
    ("nom de membre avec tiret", {"a-b": 1}),
    ("nom de membre non ASCII", {"é": 1}),
    ("nom de membre vide", {"": 1}),
    ("nom de membre de 64 caractères", {"a" * 64: 1}),
]

VALEURS = {
    "decimal": (["0", "3", "-3", "12.5", "0.05", "-0.05", "1000", "123456789012345678901234567890.1"],
                ["-0", "00", "01", "1.0", "1.50", "-0.0", "0.", ".5", "1e3", "+1", " 1", "1,5", ""]),
    "timestamp": (["2026-11-29T17:00:00.000Z", "2028-02-29T23:59:59.999Z", "2000-02-29T00:00:00.000Z"],
                  ["2026-11-29T17:00:00Z", "2026-11-29T17:00:00.000+00:00", "2026-11-29 17:00:00.000Z",
                   "2026-02-29T00:00:00.000Z", "1900-02-29T00:00:00.000Z", "2026-04-31T00:00:00.000Z",
                   "2026-13-01T00:00:00.000Z", "2026-11-29T24:00:00.000Z", "2026-12-31T23:59:60.000Z",
                   "2026-11-29t17:00:00.000z", "2026-11-29T17:00:00.0000Z"]),
    "uuid": (["0193a1b2-7c4d-7e8f-9a0b-1c2d3e4f5a6b", "3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
             ["3F2504E0-4F89-41D3-9A0C-0305E82C3301", "3f2504e04f8941d39a0c0305e82c3301",
              "{3f2504e0-4f89-41d3-9a0c-0305e82c3301}", "3f2504e0-4f89-41d3-9a0c-0305e82c330"]),
    "uuid_v4": (["3f2504e0-4f89-41d3-9a0c-0305e82c3301", "00000000-0000-4000-b000-000000000000"],
                ["0193a1b2-7c4d-7e8f-9a0b-1c2d3e4f5a6b", "3f2504e0-4f89-41d3-ca0c-0305e82c3301",
                 "3f2504e0-4f89-11d3-9a0c-0305e82c3301"]),
    "hex": (["", "00", "0aff", "deadbeef"], ["0", "0A", "0g", "abc", " 00"]),
}

COMMITS = [
    ("une colonne", "000102030405060708090a0b0c0d0e0f", {"full_name": "Hélène Dupont"}),
    ("plusieurs colonnes, ordre des noms", "ffeeddccbbaa99887766554433221100",
     {"vote_instructions": "Pour la résolution 3", "email": "helene@example.org", "full_name": "Hélène Dupont"}),
    ("valeur null et chaîne vide", "a5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a5", {"note": None, "phone": ""}),
    ("même valeur, autre sel", "000102030405060708090a0b0c0d0e10", {"full_name": "Hélène Dupont"}),
]

GENESES = [
    "org:7d3c9f0a-1b2e-4c5d-8e6f-0a1b2c3d4e5f",
    "meeting:2b8e6c4a-9d1f-4e3b-a5c7-6d8e9f0a1b2c",
    "ballots:c4f1a2b3-d5e6-4f70-8192-a3b4c5d6e7f8",
]

M = "meeting:2b8e6c4a-9d1f-4e3b-a5c7-6d8e9f0a1b2c"
CHAINES = [
    (M, [
        ("quorum.seal.v1/meeting_event/1", "5a1f0c2e-3b4d-4e5f-8a6b-7c8d9e0f1a2b",
         {"kind": "convened", "at": "2026-11-29T17:00:00.000Z", "ruleset": 3}, None, {}),
        ("quorum.seal.v1/attendance/1", "6b2e1d3f-4c5e-4f60-9b7c-8d9e0f1a2b3c",
         {"member": "0f1e2d3c-4b5a-4968-8778-695a4b3c2d1e", "mode": "remote", "at": "2026-11-29T18:02:13.000Z"},
         "101112131415161718191a1b1c1d1e1f", {"full_name": "Hélène Dupont"}),
        ("quorum.seal.v1/proxy/1", "7c3f2e40-5d6f-4071-ac8d-9e0f1a2b3c4d",
         {"grantor": "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "grantee": "0f1e2d3c-4b5a-4968-8778-695a4b3c2d1e",
          "weight": 1}, "202122232425262728292a2b2c2d2e2f",
         {"grantor_name": "José Martín", "vote_instructions": "Contre la résolution 2 \U0001F44E"}),
        ("quorum.seal.v1/ballot_receipt/1", "8d4f3051-6e70-4182-bd9e-0f1a2b3c4d5e",
         {"member": "0f1e2d3c-4b5a-4968-8778-695a4b3c2d1e", "poll": "c4f1a2b3-d5e6-4f70-8192-a3b4c5d6e7f8",
          "at": "2026-11-29T18:30:00.000Z"}, None, {}),
        ("quorum.seal.v1/meeting_event/1", "9e504162-7f81-4293-8eaf-1a2b3c4d5e6f",
         {"kind": "closed", "at": "2026-11-29T19:00:00.000Z", "ruleset": 3}, None, {}),
    ]),
    ("org:7d3c9f0a-1b2e-4c5d-8e6f-0a1b2c3d4e5f", [
        ("quorum.seal.v1/membership/1", "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
         {"member": "0f1e2d3c-4b5a-4968-8778-695a4b3c2d1e", "status": "active", "fee": "25.5"},
         "303132333435363738393a3b3c3d3e3f", {"email": "helene@example.org", "full_name": "Hélène Dupont"}),
        ("quorum.seal.v1/ruleset/1", "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e",
         {"version": 3, "quorum_percent": 25, "max_proxies": 2, "params": {}}, None, {}),
    ]),
    ("ballots:c4f1a2b3-d5e6-4f70-8192-a3b4c5d6e7f8", [
        ("quorum.seal.v1/ballot/1", "e1d2c3b4-a596-4877-9869-5a4b3c2d1e0f", {"choice": "pour"}, None, {}),
        ("quorum.seal.v1/ballot/1", "05f4e3d2-c1b0-4a99-8877-665544332211", {"choice": "blanc"}, None, {}),
        ("quorum.seal.v1/ballot/1", "f0e1d2c3-b4a5-4697-a8b9-cadbecfd0e1f", {"choice": "contre"}, None, {}),
    ]),
]


# --- Construction des fichiers ------------------------------------------------------


def entete(objet, contenu):
    return {"spec": SPEC, "generator": "tools/vectors/gen_seal_v1.py", "object": objet, **contenu}


def construire():
    fichiers = {}

    cas = []
    for nom, v in CANON:
        c = canon(v)
        cas.append({"name": nom, "input": v, "canon_utf8": c.decode("utf-8"), "canon_hex": c.hex(),
                    "sha256": H(c).hex()})
    fichiers["canon.json"] = entete("canon(x) valides (§2)", {"cases": cas})

    cas = []
    for nom, v in INVALIDES:
        try:
            canon(v)
        except Refus:
            cas.append({"name": nom, "input": v})
        else:
            raise AssertionError("canon aurait dû refuser : " + nom)
    fichiers["invalid.json"] = entete("entrées que canon v1 DOIT refuser (§2)", {"cases": cas})

    types = {}
    for t, (ok, ko) in VALEURS.items():
        assert all(VALIDATEURS[t](s) for s in ok), t
        assert not any(VALIDATEURS[t](s) for s in ko), t
        types[t] = {"valid": ok, "invalid": ko}
    fichiers["values.json"] = entete("représentations typées (§2 et §5)", {"types": types})

    cas = []
    for nom, sel, sens in COMMITS:
        s = bytes.fromhex(sel)
        pre = DS("quorum.commit.v1") + s + canon(sens)
        cas.append({"name": nom, "salt": sel, "sensitive": sens, "preimage_hex": pre.hex(),
                    "commit": commit(s, sens)})
    fichiers["commit.json"] = entete("commit_n (§6)", {"cases": cas})

    fichiers["genesis.json"] = entete("prev_0 (§6)", {"cases": [
        {"chain_id": c, "prev_0": genese(c)} for c in GENESES]})

    chaines, feuilles_ancre = [], []
    for chain_id, lignes in CHAINES:
        prev, sortie = genese(chain_id), []
        for n, (profil, row, clair, sel, sens) in enumerate(lignes):
            k = commit(bytes.fromhex(sel), sens) if sens else None
            o = objet_scelle(profil, row, n, clair, k, prev)
            seal = H(canon(o)).hex()
            ligne = {"profile": profil, "row": row, "n": n, "clear": clair}
            if sens:
                ligne.update({"salt": sel, "sensitive": sens})
            ligne.update({"commit": k, "prev": prev, "canon_utf8": canon(o).decode("utf-8"), "seal": seal})
            sortie.append(ligne)
            feuilles_ancre.append((chain_id, n, bytes.fromhex(seal)))
            prev = seal
        chaines.append({"chain_id": chain_id, "rows": sortie})
    fichiers["chains.json"] = entete("chaînes de seal_n (§4 à §6)", {"chains": chaines})

    arbres = []
    for taille in range(1, 10):
        f = [H(("quorum-vector-leaf-%d" % i).encode("utf-8")) for i in range(taille)]
        arbres.append({"size": taille, "leaves": [x.hex() for x in f], "root": mth(f).hex(),
                       "proofs": [[p.hex() for p in chemin(m, f)] for m in range(taille)]})
    feuilles_ancre.sort(key=lambda t: (t[0].encode("ascii"), t[1]))
    f = [t[2] for t in feuilles_ancre]
    ancre = {"leaf_order": [{"chain_id": c, "n": n} for c, n, _ in feuilles_ancre],
             "leaves": [x.hex() for x in f], "root": mth(f).hex()}
    fichiers["merkle.json"] = entete("MTH et preuves d'inclusion (§7)",
                                     {"trees": arbres, "anchor_over_chains": ancre})
    return {nom: (json.dumps(c, ensure_ascii=True, indent=2) + "\n").encode("ascii")
            for nom, c in fichiers.items()}


def main(argv):
    auto_controles()
    fichiers = construire()
    if "--check" in argv:
        ecarts = [n for n, b in fichiers.items() if not (OUT / n).is_file() or (OUT / n).read_bytes() != b]
        presents = {p.name for p in OUT.glob("*.json")}
        ecarts += sorted(presents - set(fichiers))
        if ecarts:
            print("Vecteurs non à jour : " + ", ".join(ecarts), file=sys.stderr)
            return 1
        print("Vecteurs seal v1 : %d fichiers à jour." % len(fichiers))
        return 0
    OUT.mkdir(parents=True, exist_ok=True)
    for nom, b in fichiers.items():
        (OUT / nom).write_bytes(b)
    print("Vecteurs seal v1 écrits dans %s" % OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
