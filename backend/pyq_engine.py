from dataclasses import dataclass
from typing import Iterable

VALID_OPTIONS = {"A", "B", "C", "D"}

@dataclass(frozen=True)
class Answer:
    question_id: int
    selected_option: str | None

@dataclass(frozen=True)
class MarkingResult:
    correct: int
    incorrect: int
    unanswered: int
    score: int
    maximum: int
    attempted: int
    accuracy: float


def calculate_score(answer_key: dict[int, str], answers: Iterable[Answer]) -> MarkingResult:
    """NEET single-correct marking: +4 correct, -1 incorrect, 0 unanswered."""
    correct = incorrect = unanswered = 0
    seen: set[int] = set()
    for answer in answers:
        if answer.question_id in seen:
            raise ValueError(f"Duplicate answer for question {answer.question_id}")
        seen.add(answer.question_id)
        selected = answer.selected_option
        if selected is None or selected == "":
            unanswered += 1
            continue
        selected = selected.upper()
        if selected not in VALID_OPTIONS:
            raise ValueError(f"Invalid option for question {answer.question_id}")
        key = answer_key.get(answer.question_id)
        if key is None:
            raise ValueError(f"No verified answer key for question {answer.question_id}")
        if selected == key.upper():
            correct += 1
        else:
            incorrect += 1
    total = len(seen)
    attempted = correct + incorrect
    score = correct * 4 - incorrect
    accuracy = round((correct / attempted) * 100, 2) if attempted else 0.0
    return MarkingResult(correct, incorrect, unanswered, score, total * 4, attempted, accuracy)
