import textwrap

import pytest

from ttpn.runner import BadRequest, run_lab

NET = {
    "places": ["p1", "p2"],
    "transitions": ["t1"],
    "marking": [1, 0],
    "arcs": [
        {"place": "p1", "transition": "t1", "direction": "pt", "type": "regular", "weight": 1},
        {"place": "p2", "transition": "t1", "direction": "tp", "type": "regular", "weight": 1},
    ],
    "labels": {"p1": "Idle"},
}


@pytest.fixture
def labs(tmp_path):
    """Writes lab files into a temporary labs folder."""
    def write(name, code):
        (tmp_path / f"{name}.py").write_text(textwrap.dedent(code))
        return tmp_path
    return write


def run(folder, function="solve", lab="incidence_matrix", **kwargs):
    return run_lab(lab, function, NET, labs_dir=folder, **kwargs)


def test_returns_the_result_and_printed_output(labs):
    folder = labs("incidence_matrix", """
        def solve(net):
            print("places:", net.places)
            return [net.label("p1"), net.label("t1"), net.marking]
    """)
    answer = run(folder)
    assert answer == {"ok": True, "result": ["Idle", "t1", [1, 0]], "stdout": "places: ('p1', 'p2')\n"}


def test_the_net_is_read_only(labs):
    folder = labs("incidence_matrix", """
        def solve(net):
            net.places = ()
    """)
    answer = run(folder)
    assert answer["error"]["kind"] == "runtime"
    assert "FrozenInstanceError" in answer["error"]["message"]
    assert answer["error"]["line"] == 3


def test_reports_a_syntax_error_with_its_line(labs):
    folder = labs("incidence_matrix", """
        def solve(net)
            return 1
    """)
    assert run(folder)["error"] == {"kind": "syntax", "message": "expected ':'", "line": 2}


def test_reports_a_runtime_error_with_the_line_in_the_lab_file(labs):
    folder = labs("incidence_matrix", """
        def helper():
            return 1 / 0

        def solve(net):
            return helper()
    """)
    error = run(folder)["error"]
    assert error["kind"] == "runtime"
    assert error["message"] == "ZeroDivisionError: division by zero"
    assert error["line"] == 3


def test_reports_a_missing_function_and_file(labs):
    folder = labs("incidence_matrix", "def other(net): return 1\n")
    assert run(folder)["error"]["kind"] == "missingFunction"
    assert run(folder, lab="firing_rule")["error"]["kind"] == "missingFile"


def test_reports_a_result_that_cannot_be_sent(labs):
    folder = labs("incidence_matrix", "def solve(net): return {1, 2}\n")
    assert run(folder)["error"]["kind"] == "notSerializable"


def test_stops_an_endless_loop(labs):
    folder = labs("incidence_matrix", "def solve(net):\n    while True:\n        pass\n")
    assert run(folder, timeout=1)["error"]["kind"] == "timeout"


def test_labs_can_import_each_other(labs):
    labs("incidence_matrix", "def double(x): return 2 * x\n")
    folder = labs("firing_rule", "from incidence_matrix import double\n\ndef solve(net): return double(21)\n")
    assert run(folder, lab="firing_rule")["result"] == 42


@pytest.mark.parametrize("lab", ["../secret", "os", "json", "ttpn", "Firing_Rule", "a.b", "lab/../../x", ""])
def test_refuses_names_that_are_not_lab_files(labs, lab):
    folder = labs("incidence_matrix", "def solve(net): return 1\n")
    with pytest.raises(BadRequest):
        run(folder, lab=lab)


def test_refuses_an_invalid_function_name(labs):
    folder = labs("incidence_matrix", "def solve(net): return 1\n")
    with pytest.raises(BadRequest):
        run(folder, function="__import__('os').system")
