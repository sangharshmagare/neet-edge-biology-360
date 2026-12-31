import pytest
from import_pyqs import validate

BASE = {"class_level":11,"chapter":"The Living World","question_text":"Question?","option_a":"A","option_b":"B","option_c":"C","option_d":"D","source_file":"sample.pdf"}

def test_valid_question_row():
    validate(BASE, 1)

def test_missing_source_is_rejected():
    row=dict(BASE); row.pop("source_file")
    with pytest.raises(ValueError, match="missing fields"): validate(row, 1)

def test_invalid_answer_key_is_rejected():
    row={**BASE,"correct_option":"E"}
    with pytest.raises(ValueError, match="invalid correct_option"): validate(row, 1)

def test_invalid_class_is_rejected():
    row={**BASE,"class_level":10}
    with pytest.raises(ValueError, match="class_level"): validate(row, 1)
