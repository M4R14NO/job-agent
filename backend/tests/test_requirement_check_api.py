import json
import pytest

from fastapi.testclient import TestClient

from app import main
from app.services import lmstudio_client


client = TestClient(main.app)
JOB = "Use Python for APIs.\nOperate ML pipelines.\nManage Kubernetes clusters."
CV = "Experience: Built Python APIs.\nProjects: Built ML pipelines."


def test_requirement_check_returns_three_categories_with_findable_sources(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: json.dumps({
        "requirements": [
            {"requirement": "Python", "status": "supported", "job_quote": "Use Python for APIs.",
             "cv_quote": "Built Python APIs."},
            {"requirement": "MLOps", "status": "weak", "job_quote": "Operate ML pipelines.",
             "cv_quote": "Built ML pipelines."},
            {"requirement": "Kubernetes", "status": "not_mentioned",
             "job_quote": "Manage Kubernetes clusters.", "cv_quote": None},
        ]
    }))
    response = client.post("/cv/check-requirements", json={
        "job_description": JOB, "cv_text": CV, "model": "test-model",
    })
    assert response.status_code == 200
    requirements = response.json()["requirements"]
    assert [row["status"] for row in requirements] == ["supported", "weak", "not_mentioned"]
    for row in requirements:
        assert JOB[row["job_start"]:row["job_end"]] == row["job_quote"]
        if row["cv_quote"]:
            assert CV[row["cv_start"]:row["cv_end"]] == row["cv_quote"]
        else:
            assert row["cv_start"] is None
            assert row["cv_end"] is None


@pytest.mark.parametrize("row", [
    {"requirement": "Python", "status": "supported", "job_quote": "Use Python for APIs.",
     "cv_quote": "Invented Python experience."},
    {"requirement": "Python", "status": "weak", "job_quote": "Invented job requirement.",
     "cv_quote": "Built Python APIs."},
    {"requirement": "Python", "status": "supported", "job_quote": "Use Python for APIs.",
     "cv_quote": None},
    {"requirement": "Python", "status": "not_mentioned", "job_quote": "Use Python for APIs.",
     "cv_quote": "Invented quote"},
    {"requirement": "Python", "status": "unknown", "job_quote": "Use Python for APIs.",
     "cv_quote": "Built Python APIs."},
    {"requirement": "Python", "status": "supported", "job_quote": " ",
     "cv_quote": " "},
])
def test_requirement_check_rejects_unverifiable_model_output(monkeypatch, row):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion",
                        lambda **kwargs: json.dumps({"requirements": [row]}))
    response = client.post("/cv/check-requirements", json={
        "job_description": JOB, "cv_text": CV, "model": "test-model",
    })
    assert response.status_code == 502
    assert "retry" in response.json()["detail"].lower()
    assert "Invented" not in response.text


@pytest.mark.parametrize("field,label", [
    ("job_description", "Job description"), ("cv_text", "CV"), ("model", "Model"),
])
def test_requirement_check_names_missing_input_without_calling_model(monkeypatch, field, label):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    def unexpected_call(**kwargs):
        pytest.fail("Missing input must not invoke the model")
    monkeypatch.setattr(lmstudio_client, "chat_completion", unexpected_call)
    payload = {"job_description": JOB, "cv_text": CV, "model": "test-model", field: " "}
    response = client.post("/cv/check-requirements", json=payload)
    assert response.status_code == 400
    assert response.json()["detail"] == f"{label} is required"


def test_requirement_check_requires_auth_and_surfaces_upstream_failure(monkeypatch):
    payload = {"job_description": JOB, "cv_text": CV, "model": "test-model"}
    monkeypatch.setenv("AUTH_ENABLED", "1")
    assert client.post("/cv/check-requirements", json=payload).status_code == 401
    monkeypatch.setenv("AUTH_ENABLED", "0")
    def timeout(**kwargs):
        raise TimeoutError("model timeout")
    monkeypatch.setattr(lmstudio_client, "chat_completion", timeout)
    response = client.post("/cv/check-requirements", json=payload)
    assert response.status_code == 504
    assert "retry" in response.json()["detail"].lower()
