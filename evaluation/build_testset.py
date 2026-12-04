import ast
import json
import random
import urllib.request
from pathlib import Path

ROWS_URL = "https://datasets-server.huggingface.co/rows?dataset=osunlp/TravelPlanner&config=validation&split=validation&offset={offset}&length=100"
SEED = 4020
PICKS = {
    "easy": {3: 7, 5: 7, 7: 6},
    "medium": {3: 7, 5: 6, 7: 7},
    "hard": {3: 6, 5: 7, 7: 7},
}
PEER_TEST = {"easy": 4, "medium": 3, "hard": 3}
CONSTRAINT_NAMES = {
    "house rule": "houseRule",
    "room type": "roomType",
    "transportation": "transportation",
    "cuisine": "cuisines",
}


def as_python(value):
    if isinstance(value, str):
        return ast.literal_eval(value)
    return value


def download_validation_set():
    rows = []
    for offset in (0, 100):
        with urllib.request.urlopen(ROWS_URL.format(offset=offset), timeout=60) as response:
            page = json.load(response)
        rows += [item["row"] for item in page["rows"]]
    if len(rows) != 180:
        raise SystemExit(f"Expected 180 validation queries, got {len(rows)}")
    return rows


def to_api_body(idx, row):
    constraints = {}
    for name, value in as_python(row["local_constraint"]).items():
        if value is not None:
            constraints[CONSTRAINT_NAMES[name]] = value
    body = {
        "query": row["query"],
        "origin": row["org"],
        "destination": row["dest"],
        "startDate": as_python(row["date"])[0],
        "days": int(row["days"]),
        "people": int(row["people_number"]),
        "budget": int(row["budget"]),
        "evalIdx": idx,
    }
    if constraints:
        body["constraints"] = constraints
    return body


def to_test_item(idx, row):
    return {
        "idx": idx,
        "level": row["level"],
        "days": int(row["days"]),
        "label": {
            "org": row["org"],
            "dest": row["dest"],
            "days": int(row["days"]),
            "visiting_city_number": int(row["visiting_city_number"]),
            "date": as_python(row["date"]),
            "people_number": int(row["people_number"]),
            "local_constraint": as_python(row["local_constraint"]),
            "budget": int(row["budget"]),
            "query": row["query"],
            "level": row["level"],
        },
        "request": to_api_body(idx, row),
        "peerTest": False,
    }


def main():
    rows = download_validation_set()
    items = [to_test_item(i + 1, row) for i, row in enumerate(rows)]
    rng = random.Random(SEED)

    chosen = []
    for level, by_days in PICKS.items():
        for days, count in by_days.items():
            group = [item for item in items if item["level"] == level and item["days"] == days]
            chosen += rng.sample(group, count)

    for level, count in PEER_TEST.items():
        short_trips = [item for item in chosen if item["level"] == level and item["days"] == 3]
        for item in rng.sample(short_trips, count):
            item["peerTest"] = True

    chosen.sort(key=lambda item: item["idx"])
    testset = {
        "benchmark": "TravelPlanner (Xie et al., ICML 2024), CC-BY-4.0",
        "source": "https://huggingface.co/datasets/osunlp/TravelPlanner",
        "split": "validation",
        "seed": SEED,
        "count": len(chosen),
        "queries": chosen,
    }

    out_file = Path(__file__).parent / "testset.json"
    out_file.write_text(json.dumps(testset, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {len(chosen)} queries to {out_file}")
    for level in PICKS:
        level_items = [item for item in chosen if item["level"] == level]
        lengths = {d: sum(1 for item in level_items if item["days"] == d) for d in (3, 5, 7)}
        print(f"  {level}: {len(level_items)} queries, by days {lengths}")
    print(f"  peer test: {sum(1 for item in chosen if item['peerTest'])} queries")


if __name__ == "__main__":
    main()
