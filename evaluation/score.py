import argparse
import json
import statistics
import sys
import types
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_TRAVELPLANNER = HERE.parents[1] / "TravelPlanner"

COMMONSENSE_NAMES = {
    "is_valid_information_in_current_city": "Within Current City",
    "is_valid_information_in_sandbox": "Within Sandbox",
    "is_reasonable_visiting_city": "Reasonable City Route",
    "is_valid_restaurants": "Diverse Restaurants",
    "is_valid_transportation": "Non-conf. Transportation",
    "is_valid_attractions": "Diverse Attractions",
    "is_valid_accommodation": "Minimum Nights Stay",
    "is_not_absent": "Complete Information",
}
HARD_NAMES = {
    "valid_cost": "Budget",
    "valid_room_rule": "Room Rule",
    "valid_cuisine": "Cuisine",
    "valid_room_type": "Room Type",
    "valid_transportation": "Transportation",
}


def load_official_checks(travelplanner_dir):
    sys.modules["gradio"] = types.SimpleNamespace(Error=Exception)
    sys.path.insert(0, str(travelplanner_dir))
    sys.path.insert(0, str(travelplanner_dir / "evaluation"))
    import commonsense_constraint
    import hard_constraint
    return commonsense_constraint.evaluation, hard_constraint.evaluation


def place_text(item):
    if not item:
        return "-"
    return f"{item['name']}, {item['city']}"


def transport_text(t):
    if not t:
        return "-"
    if t["mode"] == "flight":
        return (f"Flight Number: {t.get('flightNumber')}, from {t.get('from')} to {t.get('to')}, "
                f"Departure Time: {t.get('depTime')}, Arrival Time: {t.get('arrTime')}")
    label = "Taxi" if t["mode"] == "taxi" else "Self-driving"
    return (f"{label}, from {t.get('from')} to {t.get('to')}, duration: {t.get('duration')}, "
            f"distance: {t.get('distance')}, cost: {t.get('cost')}")


def attractions_text(attractions):
    if not attractions:
        return "-"
    return "".join(f"{a['name']}, {a['city']};" for a in attractions)


def to_official_plan(plan):
    return [
        {
            "days": day["day"],
            "current_city": day["currentCity"],
            "transportation": transport_text(day.get("transportation")),
            "breakfast": place_text(day.get("breakfast")),
            "attraction": attractions_text(day.get("attractions")),
            "lunch": place_text(day.get("lunch")),
            "dinner": place_text(day.get("dinner")),
            "accommodation": place_text(day.get("accommodation")),
        }
        for day in plan["days"]
    ]


def check_one(label, plan, commonsense_check, hard_check):
    if not plan or not plan.get("days"):
        return {"delivered": False, "commonsense": None, "hard": None, "error": None}
    official_plan = to_official_plan(plan)
    try:
        commonsense = commonsense_check(label, official_plan)
        hard = None
        if commonsense["is_not_absent"][0] and commonsense["is_valid_information_in_sandbox"][0]:
            hard = hard_check(label, official_plan)
    except Exception as error:
        return {"delivered": True, "commonsense": None, "hard": None, "error": str(error)}
    return {
        "delivered": True,
        "commonsense": {k: [v[0], v[1]] for k, v in commonsense.items()},
        "hard": None if hard is None else {k: [v[0], v[1]] for k, v in hard.items()},
        "error": None,
    }


def passes(box):
    return box is not None and all(value[0] is not False for value in box.values())


def rate(part, whole):
    return round(part / whole, 4) if whole else None


def percentile(values, p):
    if not values:
        return None
    ordered = sorted(values)
    index = max(0, round(p / 100 * len(ordered)) - 1)
    return ordered[index]


def summarize(checked, run):
    n = len(checked)
    applicable_hard = n
    for item in checked:
        applicable_hard += sum(1 for v in item["label"]["local_constraint"].values() if v is not None)

    commonsense_true = sum(
        1 for item in checked if item["commonsense"] for v in item["commonsense"].values() if v[0] is True
    )
    hard_true = sum(1 for item in checked if item["hard"] for v in item["hard"].values() if v[0] is True)
    commonsense_ok = [passes(item["commonsense"]) for item in checked]
    hard_ok = [item["hard"] is not None and passes(item["hard"]) for item in checked]
    final_ok = [c and h for c, h in zip(commonsense_ok, hard_ok)]
    delivered = [item for item in checked if item["delivered"]]
    hallucinated = [
        item for item in delivered
        if item["commonsense"] is None or item["commonsense"]["is_valid_information_in_sandbox"][0] is False
    ]

    per_rule = {}
    for key, name in COMMONSENSE_NAMES.items():
        results = [item["commonsense"][key][0] if item["commonsense"] else False for item in checked]
        per_rule[name] = {"passed": sum(1 for r in results if r is not False), "total": n}
    for key, name in HARD_NAMES.items():
        relevant = [item for item in checked if key == "valid_cost" or item["label"]["local_constraint"][
            {"valid_room_rule": "house rule", "valid_cuisine": "cuisine", "valid_room_type": "room type",
             "valid_transportation": "transportation"}[key]] is not None]
        passed = sum(1 for item in relevant if item["hard"] and item["hard"][key][0] is True)
        per_rule[name] = {"passed": passed, "total": len(relevant)}

    by_level = {}
    for level in ("easy", "medium", "hard"):
        level_items = [i for i, item in enumerate(checked) if item["level"] == level]
        by_level[level] = {
            "queries": len(level_items),
            "deliveryRate": rate(sum(1 for i in level_items if checked[i]["delivered"]), len(level_items)),
            "finalPassRate": rate(sum(1 for i in level_items if final_ok[i]), len(level_items)),
        }

    latencies = [r["latencyMs"] for r in run["results"] if r.get("latencyMs") is not None]
    costs = [r["plan"]["log"]["costUsd"] for r in run["results"]
             if r.get("plan") and r["plan"].get("log") and r["plan"]["log"].get("costUsd") is not None]
    repairs = [r["plan"]["log"].get("repairRounds", 0) for r in run["results"]
               if r.get("plan") and r["plan"].get("log")]

    return {
        "label": run.get("label"),
        "mode": run.get("mode"),
        "queries": n,
        "metrics": {
            "deliveryRate": rate(len(delivered), n),
            "commonsenseMicro": rate(commonsense_true, 8 * n),
            "commonsenseMacro": rate(sum(commonsense_ok), n),
            "hardMicro": rate(hard_true, applicable_hard),
            "hardMacro": rate(sum(hard_ok), n),
            "finalPassRate": rate(sum(final_ok), n),
            "hallucinationRate": rate(len(hallucinated), len(delivered)),
            "latencyMedianMs": statistics.median(latencies) if latencies else None,
            "latencyP95Ms": percentile(latencies, 95),
            "costPer100Usd": round(statistics.mean(costs) * 100, 4) if costs else None,
            "avgRepairRounds": round(statistics.mean(repairs), 2) if repairs else None,
        },
        "perRule": per_rule,
        "byLevel": by_level,
        "scoringErrors": [{"idx": item["idx"], "error": item["error"]} for item in checked if item["error"]],
    }


def main():
    parser = argparse.ArgumentParser(description="Score a Wayfinders run with the official TravelPlanner checks")
    parser.add_argument("run_file", help="JSON file written by run_eval.py")
    parser.add_argument("--travelplanner", default=str(DEFAULT_TRAVELPLANNER), help="Path to the TravelPlanner repo")
    args = parser.parse_args()

    run_file = Path(args.run_file).resolve()
    run = json.loads(run_file.read_text(encoding="utf-8"))
    testset = json.loads((HERE / "testset.json").read_text(encoding="utf-8"))
    labels = {q["idx"]: q for q in testset["queries"]}

    commonsense_check, hard_check = load_official_checks(Path(args.travelplanner).resolve())

    checked = []
    for result in run["results"]:
        query = labels[result["idx"]]
        outcome = check_one(query["label"], result.get("plan"), commonsense_check, hard_check)
        checked.append({"idx": result["idx"], "level": query["level"], "label": query["label"], **outcome})

    summary = summarize(checked, run)
    details = [{k: v for k, v in item.items() if k != "label"} for item in checked]
    out_file = run_file.with_name(run_file.stem + ".scores.json")
    out_file.write_text(json.dumps({"summary": summary, "details": details}, indent=2), encoding="utf-8")

    print(f"\nRun: {summary['label']} ({summary['mode']}), {summary['queries']} queries")
    for name, value in summary["metrics"].items():
        print(f"  {name:20} {value}")
    print("  per rule:")
    for name, counts in summary["perRule"].items():
        print(f"    {name:26} {counts['passed']}/{counts['total']}")
    print(f"Saved to {out_file}")


if __name__ == "__main__":
    main()
