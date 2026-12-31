"""Import reviewed PYQs from JSON into SQLite.

Expected JSON: a list of objects with class_level, chapter, question_text,
option_a..option_d, source_file, and optionally year, correct_option,
explanation, source_page. Imports are unverified by default. Use --verified
only after a human has checked the source wording and answer key.
"""
import argparse, json
from pathlib import Path
from sqlalchemy.orm import Session
from database import Base, SessionLocal, engine
from models import Question

REQUIRED = {"class_level", "chapter", "question_text", "option_a", "option_b", "option_c", "option_d", "source_file"}
VALID = {"A", "B", "C", "D"}

def validate(row, index):
    if not isinstance(row, dict): raise ValueError(f"row {index}: expected object")
    missing = REQUIRED - row.keys()
    if missing: raise ValueError(f"row {index}: missing fields {sorted(missing)}")
    if row["class_level"] not in (11, 12): raise ValueError(f"row {index}: class_level must be 11 or 12")
    for key in ("chapter", "question_text", "option_a", "option_b", "option_c", "option_d", "source_file"):
        if not isinstance(row[key], str) or not row[key].strip(): raise ValueError(f"row {index}: {key} must be non-empty text")
    answer = row.get("correct_option")
    if answer is not None and str(answer).upper() not in VALID: raise ValueError(f"row {index}: invalid correct_option")
    if row.get("year") is not None and not 1988 <= int(row["year"]) <= 2100: raise ValueError(f"row {index}: invalid year")
    if row.get("source_page") is not None and int(row["source_page"]) < 1: raise ValueError(f"row {index}: source_page must be positive")

def import_file(path: Path, verified: bool = False):
    payload = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(payload, list): raise ValueError("Top-level JSON value must be a list")
    for i, row in enumerate(payload, 1): validate(row, i)
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        inserted = 0
        for row in payload:
            item = dict(row)
            if item.get("correct_option"): item["correct_option"] = item["correct_option"].upper()
            item["verified"] = bool(verified)
            db.add(Question(**item)); inserted += 1
        db.commit()
    return inserted

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("json_file", type=Path)
    parser.add_argument("--verified", action="store_true", help="Only after manual source and answer-key verification")
    args=parser.parse_args()
    print(f"Imported {import_file(args.json_file, args.verified)} questions; verified={args.verified}")
