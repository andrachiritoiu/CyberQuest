#!/usr/bin/env python3
"""Validate reviewed Family quiz content without third-party dependencies."""
import argparse
import copy
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PRIORITY = {
    "TELNET_OPEN", "HTTP_ADMIN_CLEARTEXT", "DB_EXPOSED", "SMB_EXPOSED",
    "CAMERA_STREAM_EXPOSED", "UPNP_EXPOSED",
}
XP_PER_MISSION = 20


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text(value, location):
    require(isinstance(value, str) and bool(value.strip()),
            f"{location}: expected nonempty text")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def load_json(raw):
    return json.loads(raw, object_pairs_hook=unique_object)


def detection_codes(source):
    # Read the actual registry rather than maintaining a second list of 15 codes.
    registry = re.search(
        r"public static List<DetectionRule> all\(\)\s*\{\s*return List\.of\((.*?)\);",
        source, re.S,
    )
    require(registry is not None, "Could not locate OfficialDetectionRules.all()")
    codes = [code.strip() for code in registry.group(1).split(",")]
    require(len(codes) == len(set(codes)) == 15, "Expected exactly 15 registered rules")
    declarations = set(re.findall(
        r'^\s*([A-Z][A-Z_]+)\("(?:high|medium|low|info)"', source, re.M,
    ))
    require(set(codes) == declarations, "Rule declarations and registry differ")
    return set(codes)


def validate(data, codes):
    require(isinstance(data, dict), "Mission root must be an object keyed by detection code")
    require(set(data) == codes,
            f"Code mismatch: missing={sorted(codes-set(data))}, extra={sorted(set(data)-codes)}")
    questions = {"ro": set(), "en": set()}
    answers = {"ro": set(), "en": set()}
    longest = {"ro": 0, "en": 0}
    for code, mission in data.items():
        require(isinstance(mission, dict), f"{code}: expected object")
        require(set(mission) == {"mode", "priority", "xp", "ro", "en"},
                f"{code}: unexpected or missing mission fields")
        require(mission["mode"] == "family", f"{code}: mode must be family")
        expected_priority = "high" if code in PRIORITY else "normal"
        require(mission["priority"] == expected_priority, f"{code}: incorrect priority")
        require(type(mission["xp"]) is int and mission["xp"] == XP_PER_MISSION,
                f"{code}: XP must consistently be {XP_PER_MISSION}")
        ids_by_language = {}
        keys_by_language = {}
        for language in ("ro", "en"):
            label = f"{code}.{language}"
            lesson = mission[language]
            require(isinstance(lesson, dict), f"{label}: expected object")
            require(set(lesson) == {"title", "question", "options", "correct_answer", "feedback"},
                    f"{label}: unexpected or missing lesson fields")
            for field in ("title", "question", "correct_answer", "feedback"):
                text(lesson[field], f"{label}.{field}")
            question = lesson["question"].strip().casefold()
            require(question not in questions[language], f"{label}: repeated question")
            questions[language].add(question)
            options = lesson["options"]
            require(isinstance(options, list) and len(options) == 3,
                    f"{label}: expected exactly three options")
            ids = []
            option_texts = []
            for option in options:
                require(isinstance(option, dict) and set(option) == {"id", "text"},
                        f"{label}: invalid option shape")
                text(option["id"], f"{label}.option.id")
                text(option["text"], f"{label}.option.text")
                ids.append(option["id"])
                option_texts.append(option["text"].strip().casefold())
            require(len(set(ids)) == 3, f"{label}: option IDs must be unique")
            require(len(set(option_texts)) == 3, f"{label}: answer texts must be distinct")
            require(not (set(option_texts) & answers[language]),
                    f"{label}: answer text repeated across missions")
            answers[language].update(option_texts)
            # One scalar key referencing one unique option means exactly one marked answer.
            require(lesson["correct_answer"] in ids, f"{label}: invalid correct answer")
            correct_index = ids.index(lesson["correct_answer"])
            if len(option_texts[correct_index]) == max(map(len, option_texts)):
                longest[language] += 1
            ids_by_language[language] = set(ids)
            keys_by_language[language] = lesson["correct_answer"]
        require(ids_by_language["ro"] == ids_by_language["en"],
                f"{code}: translations must share option IDs")
        require(keys_by_language["ro"] == keys_by_language["en"],
                f"{code}: translations must share the correct answer ID")
    for language, count in longest.items():
        require(count < len(codes), f"{language}: every correct answer is the longest")
    return longest


def self_test(data, codes):
    # Mutation checks demonstrate that the validator rejects broken content.
    code = next(iter(data))
    mutations = [
        lambda d: d.pop(code),
        lambda d: d.update({"NOT_A_RULE": copy.deepcopy(d[code])}),
        lambda d: d[code].pop("en"),
        lambda d: d[code]["ro"]["options"].pop(),
        lambda d: d[code]["en"].update(correct_answer="absent"),
        lambda d: d[code]["en"].update(correct_answer=["a", "b"]),
        lambda d: d[code]["ro"].update(feedback=" "),
        lambda d: d[code].pop("xp"),
        lambda d: d[code].update(xp=True),
        lambda d: d[code].update(xp=21),
        lambda d: d[code]["ro"]["options"][1].update(
            id=d[code]["ro"]["options"][0]["id"]),
        lambda d: d[code]["ro"]["options"][1].update(
            text=d[code]["ro"]["options"][0]["text"]),
    ]
    for number, mutate in enumerate(mutations, 1):
        broken = copy.deepcopy(data)
        mutate(broken)
        try:
            validate(broken, codes)
        except ValueError:
            continue
        raise ValueError(f"Validator self-test {number} accepted invalid content")
    for raw in ('{"broken":', '{"duplicate":1,"duplicate":2}'):
        try:
            load_json(raw)
        except ValueError:
            continue
        raise ValueError("Validator self-test accepted malformed or duplicate-key JSON")
    print(f"PASS: {len(mutations) + 2} validator rejection self-tests")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--missions", type=Path, default=ROOT / "content/missions.json")
    parser.add_argument("--rules", type=Path, default=ROOT /
                        "engine/src/main/java/com/cyberquest/engine/analysis/OfficialDetectionRules.java")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    try:
        data = load_json(args.missions.read_text(encoding="utf-8"))
        codes = detection_codes(args.rules.read_text(encoding="utf-8"))
        longest = validate(data, codes)
        if args.self_test:
            self_test(data, codes)
    except (OSError, ValueError) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        return 1
    print("PASS: valid UTF-8 JSON, unique keys, exactly 15 engine detection codes")
    print("PASS: 30 complete RO/EN quizzes; three unique options and one answer each")
    print("PASS: feedback present, stable translated IDs, 20 XP, six high priorities")
    print("PASS: distinct questions/options; longest correct answers: " +
          ", ".join(f"{lang}={count}/15" for lang, count in longest.items()))
    print("Content meaning, translation quality, and feedback suitability also require editorial review.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
