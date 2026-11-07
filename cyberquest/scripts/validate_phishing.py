#!/usr/bin/env python3
"""Validate E7 fictional phishing content; Python standard library only."""
import argparse
import copy
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
EXPECTED = {
    "BANK_PHISHING": ("bank_security", True, "suspicious"),
    "PARCEL_PHISHING": ("parcel_payment", True, "suspicious"),
    "PASSWORD_PHISHING": ("account_verification", True, "suspicious"),
    "LEGITIMATE_EMAIL": ("routine_notification", False, "safe"),
}
# Reviewed fictional identities, not a list of real organizations.
SENDERS = {
    "BANK_PHISHING": {
        "ro": ("Echipa Băncii Nor de Hârtie", "alerta@verificare-nor.invalid"),
        "en": ("Papercloud Bank Team", "alert@verificare-nor.invalid"),
    },
    "PARCEL_PHISHING": {
        "ro": ("Livrări Zmeu de Hârtie", "colete@taxa-zmeu.invalid"),
        "en": ("Paper Kite Delivery", "parcels@taxa-zmeu.invalid"),
    },
    "PASSWORD_PHISHING": {
        "ro": ("Suport Clubul Pixel de Hârtie", "conturi@suport-pixel.invalid"),
        "en": ("Paper Pixel Club Support", "accounts@suport-pixel.invalid"),
    },
    "LEGITIMATE_EMAIL": {
        "ro": ("Biblioteca Felinar de Hârtie", "notificari@biblioteca-felinar.invalid"),
        "en": ("Paper Lantern Library", "notices@biblioteca-felinar.invalid"),
    },
}
RESERVED_SUFFIXES = (".example", ".test", ".invalid")
EMAIL = re.compile(r"[A-Za-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@([A-Za-z0-9.-]+)")
DOMAIN = re.compile(r"(?<![\w-])(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,63}\b")
URLISH = re.compile(r"""\b(?:[a-z][a-z0-9+.-]*://|www\.|(?:mailto|javascript|data):)[^\s<>"']+""", re.I)
# Extra defense for common accidental real-brand substitutions. Editorial review
# is still needed: no finite list can identify every real organization worldwide.
REAL_BRANDS = re.compile(
    r"\b(?:Google|Microsoft|Apple|PayPal|Amazon|DHL|FedEx|UPS|Revolut|"
    r"Banca Transilvania|Raiffeisen|ING|BCR|BRD|DPD|Fan Courier|Sameday)\b", re.I,
)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text(value, location):
    require(isinstance(value, str) and bool(value.strip()), f"{location}: missing text")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def load_json(raw):
    return json.loads(raw, object_pairs_hook=unique_object)


def reserved(host):
    return bool(host and host.isascii() and host.lower().endswith(RESERVED_SUFFIXES)
                and all(re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?", part)
                        for part in host.split(".")))


def check_url(value, location):
    text(value, location)
    try:
        parsed = urlsplit(value)
        valid = (parsed.scheme == "https" and reserved(parsed.hostname)
                 and parsed.username is None and parsed.password is None
                 and parsed.port is None and not parsed.query and not parsed.fragment
                 and not any(c.isspace() for c in value)
                 and "\\" not in value)
        require(valid, f"{location}: only HTTPS URLs on reserved domains without credentials, ports, queries or fragments")
    except ValueError as error:
        raise ValueError(f"{location}: invalid or non-reserved URL") from error


def all_strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for child in value.values():
            yield from all_strings(child)
    elif isinstance(value, list):
        for child in value:
            yield from all_strings(child)


def validate(data):
    require(isinstance(data, dict) and set(data) == set(EXPECTED),
            "Expected exactly the four stable scenario IDs")
    counts = {True: 0, False: 0}
    subjects = {"ro": set(), "en": set()}
    for scenario_id, scenario in data.items():
        location = scenario_id
        require(isinstance(scenario, dict) and set(scenario) == {
            "category", "is_phishing", "correct_answer", "ro", "en",
        }, f"{location}: unexpected or missing scenario fields")
        category, phishing, answer = EXPECTED[scenario_id]
        require(scenario["category"] == category, f"{location}: incorrect category")
        require(type(scenario["is_phishing"]) is bool and scenario["is_phishing"] == phishing,
                f"{location}: incorrect phishing flag")
        require(scenario["correct_answer"] == answer, f"{location}: incorrect classification")
        counts[phishing] += 1
        for lang in ("ro", "en"):
            loc = f"{location}.{lang}"
            lesson = scenario[lang]
            require(isinstance(lesson, dict) and set(lesson) == {
                "sender_name", "sender_email", "subject", "body", "link_text", "link_url",
                "explanation", "clues", "feedback", "question", "options",
            }, f"{loc}: incomplete translation or unexpected fields")
            for field in ("sender_name", "sender_email", "subject", "body", "explanation", "question"):
                text(lesson[field], f"{loc}.{field}")
            require((lesson["sender_name"], lesson["sender_email"]) == SENDERS[scenario_id][lang],
                    f"{loc}: sender must be the reviewed fictional identity")
            email = EMAIL.fullmatch(lesson["sender_email"])
            require(email is not None and reserved(email.group(1)), f"{loc}: invalid/reserved sender address")
            require(lesson["subject"].casefold() not in subjects[lang], f"{loc}: repeated subject")
            subjects[lang].add(lesson["subject"].casefold())
            require(isinstance(lesson["clues"], list) and len(lesson["clues"]) >= 3,
                    f"{loc}: at least three concrete clues required")
            for clue in lesson["clues"]:
                text(clue, f"{loc}.clues")
            require(len(set(lesson["clues"])) == len(lesson["clues"]), f"{loc}: repeated clue")
            feedback = lesson["feedback"]
            require(isinstance(feedback, dict) and set(feedback) == {"correct", "incorrect"},
                    f"{loc}: both feedback outcomes required")
            for outcome in ("correct", "incorrect"):
                text(feedback[outcome], f"{loc}.feedback.{outcome}")
            require(feedback["correct"] != feedback["incorrect"], f"{loc}: distinct feedback required")
            options = lesson["options"]
            require(isinstance(options, list) and len(options) == 2, f"{loc}: exactly two classifications")
            ids, labels = [], []
            for option in options:
                require(isinstance(option, dict) and set(option) == {"id", "text"}, f"{loc}: invalid option")
                text(option["id"], f"{loc}.option.id")
                text(option["text"], f"{loc}.option.text")
                ids.append(option["id"])
                labels.append(option["text"])
            require(ids == ["safe", "suspicious"] and len(set(labels)) == 2,
                    f"{loc}: stable unique safe/suspicious choices required")
            require(answer in ids, f"{loc}: answer must reference an option")
            if phishing:
                text(lesson["link_text"], f"{loc}.link_text")
                check_url(lesson["link_url"], f"{loc}.link_url")
            else:
                require(lesson["link_text"] is None and lesson["link_url"] is None,
                        f"{loc}: this reviewed routine notification has no link")
    require(counts == {True: 3, False: 1}, "Expected three phishing and one legitimate scenario")
    for value in all_strings(data):
        require(not re.search(r"<[^>]+>", value), "HTML/forms/markup are not permitted in scenario text")
        require(not REAL_BRANDS.search(value), "Real-brand name found; use reviewed fictional identities")
        for match in EMAIL.finditer(value):
            require(reserved(match.group(1)), "Non-reserved email embedded in text")
        for match in DOMAIN.finditer(value):
            require(reserved(match.group(0)), "Non-reserved domain embedded in text")
        for match in URLISH.finditer(value):
            check_url(match.group(0).rstrip(".,;!?)"), "embedded URL")
    return data


def self_test(data):
    mutations = [
        lambda d: d.pop("BANK_PHISHING"),
        lambda d: d.update(EXTRA=copy.deepcopy(d["BANK_PHISHING"])),
        lambda d: d["BANK_PHISHING"].pop("en"),
        lambda d: d["BANK_PHISHING"].update(is_phishing=False),
        lambda d: d["BANK_PHISHING"].update(correct_answer="safe"),
        lambda d: d["BANK_PHISHING"]["ro"]["feedback"].pop("incorrect"),
        lambda d: d["BANK_PHISHING"]["en"].update(sender_email="alert@active.com"),
        lambda d: d["BANK_PHISHING"]["en"].update(link_url="https://active.com/login"),
        lambda d: d["BANK_PHISHING"]["en"].update(link_url="https://127.0.0.1/login"),
        lambda d: d["BANK_PHISHING"]["en"].update(link_url="javascript:alert(1)"),
        lambda d: d["BANK_PHISHING"]["en"].update(body="Visit https://active.com"),
        lambda d: d["BANK_PHISHING"]["en"].update(body="Reply to user@active.com"),
        lambda d: d["BANK_PHISHING"]["en"].update(body="Contact PayPal"),
        lambda d: d["BANK_PHISHING"]["en"].update(body="<form>password</form>"),
        lambda d: d["LEGITIMATE_EMAIL"]["ro"].update(link_url="https://library.invalid"),
        lambda d: d["BANK_PHISHING"]["en"].update(clues=[]),
        lambda d: d["BANK_PHISHING"]["en"]["options"][1].update(id="safe"),
        lambda d: d["BANK_PHISHING"].update(network_score=100),
    ]
    for index, mutate in enumerate(mutations, 1):
        broken = copy.deepcopy(data)
        mutate(broken)
        try:
            validate(broken)
        except ValueError:
            continue
        raise ValueError(f"Self-test {index} accepted invalid content")
    for raw in ('{"invalid":', '{"BANK_PHISHING":1,"BANK_PHISHING":2}'):
        try:
            load_json(raw)
        except ValueError:
            continue
        raise ValueError("Self-test accepted malformed or duplicate-key JSON")
    try:
        b"\xff".decode("utf-8")
    except UnicodeDecodeError:
        pass
    else:
        raise ValueError("UTF-8 self-test failed")
    print(f"PASS: {len(mutations) + 3} validator rejection self-tests")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--content", type=Path, default=ROOT / "content/phishing.json")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    try:
        data = validate(load_json(args.content.read_text(encoding="utf-8")))
        if args.self_test:
            self_test(data)
    except (OSError, ValueError) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        return 1
    print("PASS: UTF-8 JSON with unique keys and exactly four stable scenario IDs")
    print("PASS: three phishing / one legitimate; eight complete RO/EN versions")
    print("PASS: classifications, clues, choices and both feedback outcomes present")
    print("PASS: reserved-domain addresses/URLs throughout; reviewed fictional senders; no HTML")
    print("PASS: no scan, detection or network-score fields")
    print("Brand checks supplement editorial review; they cannot identify every real organization.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
