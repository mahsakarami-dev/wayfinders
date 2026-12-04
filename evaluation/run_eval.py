import argparse
import json
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent


def send_plan_request(api, body, timeout):
    request = urllib.request.Request(
        api.rstrip("/") + "/api/plans",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    start = time.perf_counter()
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            plan = json.loads(response.read().decode("utf-8"))
            return round((time.perf_counter() - start) * 1000), plan, None
    except urllib.error.HTTPError as error:
        text = error.read().decode("utf-8", errors="replace")
        return round((time.perf_counter() - start) * 1000), None, f"HTTP {error.code}: {text[:300]}"
    except Exception as error:
        return round((time.perf_counter() - start) * 1000), None, str(error)


def main():
    parser = argparse.ArgumentParser(description="Send the Wayfinders test set to the API and save every plan")
    parser.add_argument("mode", choices=["agent", "baseline"])
    parser.add_argument("--api", default="http://localhost:4100")
    parser.add_argument("--peer", action="store_true", help="Only the 10 peer-test queries")
    parser.add_argument("--limit", type=int, help="Only the first N queries")
    parser.add_argument("--out", help="Run file to write")
    parser.add_argument("--timeout", type=int, default=300, help="Seconds to wait for one plan")
    args = parser.parse_args()

    testset = json.loads((HERE / "testset.json").read_text(encoding="utf-8"))
    queries = testset["queries"]
    if args.peer:
        queries = [q for q in queries if q.get("peerTest")]
    if args.limit:
        queries = queries[: args.limit]

    label = f"{args.mode}-{datetime.now().strftime('%Y-%m-%d-%H%M')}"
    out = Path(args.out) if args.out else HERE / f"run-{label}.json"
    run = {"label": label, "mode": args.mode, "api": args.api, "results": []}

    for number, query in enumerate(queries, start=1):
        body = {**query["request"], "mode": args.mode}
        latency, plan, error = send_plan_request(args.api, body, args.timeout)
        run["results"].append({"idx": query["idx"], "latencyMs": latency, "plan": plan, "error": error})
        out.write_text(json.dumps(run, indent=2), encoding="utf-8")
        outcome = f"{plan['status']}, ${plan['totals']['total']} of ${query['request']['budget']}" if plan else error[:80]
        print(f"[{number}/{len(queries)}] idx {query['idx']} ({query['level']}, {query['days']}d): {outcome} in {latency / 1000:.1f}s")

    delivered = sum(1 for r in run["results"] if r["plan"])
    print(f"\nDelivered {delivered}/{len(queries)} plans. Saved to {out}")


if __name__ == "__main__":
    main()
