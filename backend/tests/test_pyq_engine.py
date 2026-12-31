import pytest
from pyq_engine import Answer, calculate_score


def test_neet_marking_correct_incorrect_unanswered():
    result = calculate_score(
        {1: "B", 2: "D", 3: "A"},
        [Answer(1, "B"), Answer(2, "A"), Answer(3, None)],
    )
    assert result.correct == 1
    assert result.incorrect == 1
    assert result.unanswered == 1
    assert result.score == 3
    assert result.maximum == 12
    assert result.accuracy == 50.0


def test_all_unanswered_has_zero_accuracy():
    result = calculate_score({1: "A"}, [Answer(1, None)])
    assert result.score == 0
    assert result.accuracy == 0.0


def test_duplicate_answers_are_rejected():
    with pytest.raises(ValueError, match="Duplicate answer"):
        calculate_score({1: "A"}, [Answer(1, "A"), Answer(1, "B")])


def test_missing_answer_key_is_rejected():
    with pytest.raises(ValueError, match="No verified answer key"):
        calculate_score({}, [Answer(1, "A")])
