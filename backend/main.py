from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from database import Base, engine, get_db
from models import Question
from pyq_engine import Answer, calculate_score

Base.metadata.create_all(bind=engine)
app = FastAPI(title="NEET EDGE 2027 · Biology 360", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://127.0.0.1:5500", "http://localhost:5500", "http://127.0.0.1:5173", "http://localhost:5173"], allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

class SubmittedAnswer(BaseModel):
    question_id: int
    selected_option: str | None = Field(default=None, pattern="^[ABCDabcd]$")

class SubmitPayload(BaseModel):
    answers: list[SubmittedAnswer]

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "NEET EDGE Biology 360"}

@app.get("/api/chapters")
def chapters(class_level: int | None = Query(default=None, ge=11, le=12), db: Session = Depends(get_db)):
    stmt = select(Question.class_level, Question.chapter).where(Question.verified.is_(True)).distinct()
    if class_level is not None:
        stmt = stmt.where(Question.class_level == class_level)
    rows = db.execute(stmt.order_by(Question.class_level, Question.chapter)).all()
    return [{"class_level": row[0], "chapter": row[1]} for row in rows]

@app.get("/api/pyq")
def get_pyqs(class_level: int | None = Query(default=None, ge=11, le=12), chapter: str | None = None, year: int | None = Query(default=None, ge=1988, le=2100), limit: int = Query(default=30, ge=1, le=90), db: Session = Depends(get_db)):
    stmt = select(Question).where(Question.verified.is_(True))
    if class_level is not None:
        stmt = stmt.where(Question.class_level == class_level)
    if chapter:
        stmt = stmt.where(Question.chapter == chapter)
    if year is not None:
        stmt = stmt.where(Question.year == year)
    rows = db.scalars(stmt.order_by(Question.id).limit(limit)).all()
    # Never send answer keys or explanations during a live attempt.
    return [{"id": q.id, "class_level": q.class_level, "chapter": q.chapter, "year": q.year, "question": q.question_text, "options": {"A": q.option_a, "B": q.option_b, "C": q.option_c, "D": q.option_d}} for q in rows]

@app.post("/api/submit")
def submit(payload: SubmitPayload, db: Session = Depends(get_db)):
    ids = [item.question_id for item in payload.answers]
    if len(ids) != len(set(ids)):
        raise HTTPException(status_code=422, detail="Duplicate question IDs are not allowed")
    questions = db.scalars(select(Question).where(Question.id.in_(ids), Question.verified.is_(True))).all()
    if len(questions) != len(ids):
        raise HTTPException(status_code=400, detail="One or more questions are unavailable or not verified")
    key = {q.id: q.correct_option for q in questions if q.correct_option}
    if len(key) != len(questions):
        raise HTTPException(status_code=409, detail="Verified answer key is missing for one or more questions")
    try:
        result = calculate_score(key, [Answer(a.question_id, a.selected_option) for a in payload.answers])
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"correct": result.correct, "incorrect": result.incorrect, "unanswered": result.unanswered, "attempted": result.attempted, "score": result.score, "maximum": result.maximum, "accuracy": result.accuracy}
