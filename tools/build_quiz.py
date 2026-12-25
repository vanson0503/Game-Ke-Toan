"""Build the offline question bank and a human-readable study edition."""
from pathlib import Path
import json
import random
from collections import Counter
from quiz_content import SOURCES, concept_rows
from quiz_calculations import calculation_rows
from quiz_scenarios import scenario_rows

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "quiz"
LEVELS = {"easy": "Dễ", "medium": "Trung bình", "hard": "Khó"}
TYPES = {"theory": "Lý thuyết", "scenario": "Tình huống"}


def main():
    rows = [*concept_rows(), *calculation_rows(), *scenario_rows()]
    assert len(rows) == 1000, len(rows)
    assert Counter(r["type"] for r in rows) == {"theory": 500, "scenario": 500}
    assert len({r["question"] for r in rows}) == 1000
    rows.sort(key=lambda r: (list(TYPES).index(r["type"]), list(LEVELS).index(r["level"])))
    rng = random.Random(20261224)
    for i, row in enumerate(rows, 1):
        assert row["source"] in SOURCES, row["source"]
        assert len(set(row["options"])) == 4, row["question"]
        correct = row["options"][row["answer"]]
        rng.shuffle(row["options"])
        row["answer"] = row["options"].index(correct)
        row["id"] = f"Q{i:04d}"
    OUT.mkdir(parents=True, exist_ok=True)
    def write_json(name, value):
        (OUT/name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    write_json("questions.json", rows)
    sources = {k: {"title": v[0], "url": v[1]} for k,v in SOURCES.items()}
    write_json("sources.json", sources)
    lines = ["# Bộ 1.000 câu hỏi kế toán", "",
             "500 câu lý thuyết và bài tính, 500 câu tình huống. Một phần câu được tạo từ mẫu có dữ kiện hoặc yêu cầu thay đổi. Các nguồn là tài liệu tham khảo khái niệm, không phải đáp án pháp lý cho mọi doanh nghiệp.", ""]
    for r in rows:
        lines += [f"## {r['id']} · {TYPES[r['type']]} · {LEVELS[r['level']]}", "",
                  r["question"], ""]
        lines += [f"{chr(65+i)}. {option}" for i,option in enumerate(r["options"])]
        lines += ["", f"**Đáp án {chr(65+r['answer'])}.** {r['explanation']}",
                  f"Nguồn tham khảo: {sources[r['source']]['title']}", ""]
    lines += ["# Danh mục nguồn", ""]
    lines += [f"- {s['title']}" + (f" — {s['url']}" if s["url"] else "") for s in sources.values()]
    (OUT/"bo-1000-cau-hoi.md").write_text("\n".join(lines), encoding="utf-8")
    print("Đã tạo 1.000 câu hỏi:", dict(Counter((r["type"],r["level"]) for r in rows)))


if __name__ == "__main__":
    main()
