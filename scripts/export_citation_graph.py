#!/usr/bin/env python3
"""Export a fast, interactive 7-code French tax law citation graph from
lean/ImpotsLean/Corpus/CrossRefs.lean (13,050 verified edges) and site/src/data/defects.json."""

import json
import re
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CROSSREFS_FILE = ROOT / "lean" / "ImpotsLean" / "Corpus" / "CrossRefs.lean"
DEFECTS_FILE = ROOT / "site" / "src" / "data" / "defects.json"
OUT_SITE = ROOT / "site" / "src" / "data" / "citation_graph.json"
OUT_API = ROOT / "site" / "public" / "api" / "citation-graph.json"

EDGE_RE = re.compile(r'⟨⟨\.([A-Za-z0-9_]+),\s*"([^"]+)"⟩,\s*⟨\.([A-Za-z0-9_]+),\s*"([^"]+)"⟩')

FLAGSHIP_ARTICLES = [
    "CGI:197",
    "CGI:200-0 A",
    "CGI:200 A",
    "CGI:224",
    "CGI:167 bis",
    "CGI:150 U",
    "CGI:150 VC",
    "CGI:150 VB",
    "CGI:150 VH bis",
    "CGI:219",
    "CGI:145",
    "CGI:216",
    "CGI:777",
    "CGI:779",
    "CGI:964",
    "CGI:977",
    "CGI:990 I",
    "CGI:163 quatervicies",
    "CGI:1647 D",
    "CGI:1727",
    "CGI:1728",
    "CGI:1729",
    "CGI:256",
    "CGI:278-0 bis",
    "CGI:39",
    "CGI:50-0",
    "CGI:156",
    "CGI:200",
    "LPF:L169",
    "LPF:L176",
]


def main() -> None:
    text = CROSSREFS_FILE.read_text(encoding="utf-8")
    out_edges: dict[str, set[str]] = defaultdict(set)
    in_edges: dict[str, set[str]] = defaultdict(set)
    codes_seen: set[str] = set()
    total_edges = 0

    for m in EDGE_RE.finditer(text):
        src_code, src_art, tgt_code, tgt_art = m.groups()
        src = f"{src_code}:{src_art}"
        tgt = f"{tgt_code}:{tgt_art}"
        codes_seen.add(src_code)
        codes_seen.add(tgt_code)
        if tgt not in out_edges[src]:
            out_edges[src].add(tgt)
            in_edges[tgt].add(src)
            total_edges += 1

    # Load broken / defective edges from defects.json
    defects_raw = json.loads(DEFECTS_FILE.read_text(encoding="utf-8"))
    broken_by_source: dict[str, list[dict]] = defaultdict(list)
    defect_counts: dict[str, int] = {}

    for kind in ["dangling_repealed", "unicode_typos", "dead_subdivisions", "wrong_prefixes", "missing_hyphens", "target_abroge"]:
        items = defects_raw.get(kind, [])
        defect_counts[kind] = len(items)
        for it in items:
            src = it.get("source_id")
            tgt = it.get("target_id")
            if src and tgt:
                broken_by_source[src].append(
                    {
                        "target": tgt,
                        "kind": kind,
                        "fix": it.get("suggested_fix") or "",
                        "law": (it.get("introduced_by") or {}).get("law") or "",
                        "legiId": it.get("source_legi_id") or "",
                    }
                )

    all_nodes = set(out_edges.keys()) | set(in_edges.keys()) | set(broken_by_source.keys())

    # Rank nodes by total degree (in + out) and keep flagship + top 260 hubs + all defect sources
    def degree(n: str) -> int:
        return len(in_edges.get(n, ())) + len(out_edges.get(n, ()))

    ranked = sorted(all_nodes, key=lambda n: (-degree(n), n))
    keep_set = set(FLAGSHIP_ARTICLES) | set(ranked[:260]) | set(broken_by_source.keys())

    nodes_payload = []
    for n in sorted(keep_set, key=lambda x: (-degree(x), x)):
        code, _, art = n.partition(":")
        inc = sorted(in_edges.get(n, ()))[:24]
        outc = sorted(out_edges.get(n, ()))[:24]
        brk = broken_by_source.get(n, [])[:12]
        nodes_payload.append(
            {
                "id": n,
                "code": code,
                "article": art,
                "inCount": len(in_edges.get(n, ())),
                "outCount": len(out_edges.get(n, ())),
                "brokenCount": len(broken_by_source.get(n, ())),
                "flagship": n in FLAGSHIP_ARTICLES,
                "inSample": inc,
                "outSample": outc,
                "broken": brk,
            }
        )

    payload = {
        "apiVersion": "1.0",
        "totalNodesInCorpus": len(all_nodes),
        "totalEdgesInCorpus": total_edges,
        "indexedNodes": len(nodes_payload),
        "codes": sorted(codes_seen),
        "defectCounts": defect_counts,
        "nodes": nodes_payload,
    }

    raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    OUT_SITE.write_text(raw, encoding="utf-8")
    OUT_API.write_text(raw, encoding="utf-8")
    print(
        f"Exported citation_graph.json: {len(all_nodes)} corpus nodes, {total_edges} edges, "
        f"{len(nodes_payload)} indexed hubs ({len(raw)//1024} KB)"
    )


if __name__ == "__main__":
    main()
