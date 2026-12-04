import argparse
import json
import os
import urllib.error
import urllib.request
from pathlib import Path


def build_body(summary, label, model):
    mode = summary["mode"]
    return {
        "label": label or summary["label"],
        "mode": mode,
        "split": "validation",
        "queries": summary["queries"],
        "planner": {"name": f"llm-{mode}", "model": model},
        "metrics": summary["metrics"],
        "perRule": summary["perRule"],
        "byLevel": summary["byLevel"],
        "scoringErrors": summary["scoringErrors"],
        "notes": f"Scored with the official TravelPlanner checks. Run file: {summary['label']}",
    }


def main():
    parser = argparse.ArgumentParser(description="Save one scored run to the database through POST /api/eval")
    parser.add_argument("scores_file", help=".scores.json file written by score.py")
    parser.add_argument("--label", help="Name shown on the Evaluation page")
    parser.add_argument("--api", default="http://localhost:4100")
    parser.add_argument("--model", default="claude-haiku-5-5")
    args = parser.parse_args()

    token = os.environ.get("ADMIN_TOKEN")
    if not token:
        raise SystemExit("Set ADMIN_TOKEN first, e.g. $env:ADMIN_TOKEN=\"...\"")

    summary = json.loads(Path(args.scores_file).read_text(encoding="utf-8"))["summary"]
    body = build_body(summary, args.label, args.model)
    request = urllib.request.Request(
        args.api.rstrip("/") + "/api/eval",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "X-Admin-Token": token},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            saved = json.loads(response.read().decode("utf-8"))
            print(f"Saved \"{saved['label']}\" ({saved['mode']}) with id {saved['_id']}")
    except urllib.error.HTTPError as error:
        raise SystemExit(f"HTTP {error.code}: {error.read().decode('utf-8', errors='replace')}")


if __name__ == "__main__":
    main()
