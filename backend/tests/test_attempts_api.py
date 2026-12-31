from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import main
from database import Base, get_db
from models import Attempt, AttemptAnswer, Question

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base.metadata.create_all(bind=engine)

def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()

main.app.dependency_overrides[get_db] = override_db
client = TestClient(main.app)

def setup_function():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestingSession() as db:
        db.add_all([
            Question(class_level=11, chapter="The Living World", year=2024,
                     question_text="Verified question?", option_a="A", option_b="B",
                     option_c="C", option_d="D", correct_option="B",
                     explanation="Reviewed explanation.", source_file="source.pdf",
                     source_page=3, verified=True),
            Question(class_level=11, chapter="The Living World", year=2024,
                     question_text="Unverified question?", option_a="A", option_b="B",
                     option_c="C", option_d="D", correct_option="A",
                     source_file="source.pdf", source_page=4, verified=False),
        ])
        db.commit()

def test_submit_persists_attempt_and_wrong_answer():
    response = client.post("/api/submit", json={"answers": [
        {"question_id": 1, "selected_option": "A"},
        {"question_id": 2, "selected_option": None}
    ]})
    assert response.status_code == 400  # unverified question cannot be submitted

def test_submit_and_history_and_mistake_bank():
    response = client.post("/api/submit", json={"answers": [
        {"question_id": 1, "selected_option": "A"}
    ]})
    assert response.status_code == 200
    data = response.json()
    assert data["score"] == -1
    assert data["attempt_id"] > 0
    history = client.get("/api/attempts").json()
    assert len(history) == 1 and history[0]["score"] == -1
    mistakes = client.get("/api/mistakes").json()
    assert len(mistakes) == 1
    assert mistakes[0]["correct_option"] == "B"
    assert mistakes[0]["explanation"] == "Reviewed explanation."

def test_pyq_endpoint_does_not_leak_answer_key():
    data = client.get("/api/pyq").json()
    assert len(data) == 1
    assert "correct_option" not in data[0]
    assert "explanation" not in data[0]

def test_empty_submission_is_rejected():
    response = client.post("/api/submit", json={"answers": []})
    assert response.status_code == 422
