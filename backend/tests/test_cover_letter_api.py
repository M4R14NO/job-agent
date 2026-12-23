from fastapi.testclient import TestClient

from app import main
from app.services import cv_storage


client = TestClient(main.app)


def test_generation_checks_claims_against_cv_not_job(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    calls = []

    def complete(**kwargs):
        calls.append(kwargs["messages"])
        return next(answers)

    monkeypatch.setattr(main, "chat_completion", complete)
    request = {"resume_text": "Built APIs.", "job_title": "Engineer", "job_description": "Requires AWS.",
               "model": "test", "output_language": "german"}
    answers = iter(["Ich beherrsche AWS.", '{"supported":false,"quotes":[]}'])
    assert client.post("/cover-letter", json=request).status_code == 502
    assert "German" in calls[0][0]["content"]
    assert "Requires AWS" not in calls[1][1]["content"]
    answers = iter(["Ich entwickelte APIs.", '{"supported":true,"quotes":["Built APIs."]}'])
    assert client.post("/cover-letter", json=request).json() == {"cover_letter": "Ich entwickelte APIs."}
    answers = iter(["Ich beherrsche AWS.", '{"supported":true,"quotes":["AWS"]}'])
    assert client.post("/cover-letter", json=request).status_code == 502


def test_drafts_survive_job_switch_without_changing_cv(tmp_path, monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(cv_storage, "DEFAULT_PROFILE_STORE", str(tmp_path / "profiles.json"))
    path = "/cv/profiles/sample"
    original = client.put(path, json={
        "schema_version": main.CANONICAL_SCHEMA_VERSION, "profile_id": "sample",
        "revision": 0, "data": {"summary": "Built APIs."},
    }).json()
    job = {"profile_id": "sample", "job_title": "Engineer", "company": "Example"}
    for description in ("Python", "Java"):
        context = {**job, "job_description": description}
        assert client.post("/cover-letter/draft", json=context).json() == {"cover_letter": ""}
        assert client.put("/cover-letter/draft", json={
            **context, "cover_letter": f"Dear team,\n\n{description}",
        }).status_code == 200
    assert client.post("/cover-letter/draft", json={
        **job, "job_description": "Python",
    }).json() == {"cover_letter": "Dear team,\n\nPython"}
    assert client.get(path).json() == original
    assert client.delete(path).is_success
    assert client.post("/cover-letter/draft", json=context).json() == {"cover_letter": ""}
