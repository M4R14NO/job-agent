import json
import pytest

from fastapi.testclient import TestClient

from app import main
from app.services import lmstudio_client


client = TestClient(main.app)
JOB = "Use Python for APIs.\nOperate ML pipelines.\nManage Kubernetes clusters."
CV = "Experience: Built Python APIs.\nProjects: Built ML pipelines."


def test_requirement_check_verifies_markdown_quotes_against_original_source(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    job = (
        "🧪\n**Entwurf skalierbarer KI\\-Architekturen:** Entwicklung von "
        "ML\\- und GenAI\\-Modellen\n**Sprache:** sicheres Deutsch \\& Englisch"
    )
    quotes = [
        "Entwurf skalierbarer KI-Architekturen: Entwicklung von ML- und GenAI-Modellen",
        "Sprache: sicheres Deutsch & Englisch",
    ]
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs:
                        "```json\n" + json.dumps({"requirements": [
                            {"requirement": quote, "status": "supported",
                             "job_quote": quote, "cv_quote": "Built Python APIs."}
                            for quote in quotes
                        ]}) + "\n```")
    response = client.post("/cv/check-requirements", json={
        "job_description": job, "cv_text": CV, "model": "test-model",
    })
    assert response.status_code == 200
    result = response.json()
    assert result["complete"] is True
    assert result["rejected_count"] == 0
    rows = result["requirements"]
    assert len(rows) == 2
    assert rows[0]["job_start"] == 4
    assert rows[0]["job_quote"] == (
        "Entwurf skalierbarer KI\\-Architekturen:** Entwicklung von ML\\- und GenAI\\-Modellen"
    )
    assert rows[1]["job_quote"] == "Sprache:** sicheres Deutsch \\& Englisch"
    for row in rows:
        assert job[row["job_start"]:row["job_end"]] == row["job_quote"]
        assert CV[row["cv_start"]:row["cv_end"]] == row["cv_quote"]


def test_requirement_check_replays_the_reported_architecture_row(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    job = (
        "Entwurf skalierbarer KI\\-Architekturen: Entwicklung von performanten Architekturen "
        "und Integration von ML\\- und GenAI\\-Modellen in Kundenumgebungen "
        "(z.\u202f SAP, CRM, Microservices)"
    )
    quote = (
        "Entwurf skalierbarer KI-Architekturen: Entwicklung von performanten Architekturen "
        "und Integration von ML- und GenAI-Modellen in Kundenumgebungen "
        "(z.\u202f SAP, CRM, Microservices)"
    )
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs:
                        "```json\n" + json.dumps({"requirements": [{
                            "requirement": "Entwurf skalierbarer KI-Architekturen",
                            "status": "supported", "job_quote": quote,
                            "cv_quote": "Built Python APIs.",
                        }]}) + "\n```")
    response = client.post("/cv/check-requirements", json={
        "job_description": job, "cv_text": CV, "model": "test-model",
    })
    assert response.status_code == 200
    row = response.json()["requirements"][0]
    assert row["job_quote"] == job
    assert row["job_start"] == 0
    assert row["job_end"] == len(job)


def test_requirement_check_preserves_unicode_and_whitespace_in_source_offsets(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    job = "🧪\n**Cloud\\-native:**\t  APIs\u00a0&\nMLOps"
    cv = "summary: 🧪\nBuilt\t  APIs"
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs:
                        json.dumps({"requirements": [{
                            "requirement": "Cloud", "status": "supported",
                            "job_quote": "Cloud-native: APIs & MLOps",
                            "cv_quote": "Built APIs",
                        }]}))
    response = client.post("/cv/check-requirements", json={
        "job_description": job, "cv_text": cv, "model": "test-model",
    })
    assert response.status_code == 200
    row = response.json()["requirements"][0]
    assert row["job_start"] == 4
    assert row["job_quote"] == "Cloud\\-native:**\t  APIs\u00a0&\nMLOps"
    assert row["cv_start"] == 11
    assert row["cv_quote"] == "Built\t  APIs"
    assert job[row["job_start"]:row["job_end"]] == row["job_quote"]
    assert cv[row["cv_start"]:row["cv_end"]] == row["cv_quote"]


@pytest.mark.parametrize("content", [
    "not JSON", "```json\n{broken}\n```", '{"requirements": []}', '{"requirements": {}}',
])
def test_requirement_check_reports_invalid_or_empty_response_with_retry(monkeypatch, content):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: content)
    response = client.post("/cv/check-requirements", json={
        "job_description": JOB, "cv_text": CV, "model": "test-model",
    })
    assert response.status_code == 502
    detail = response.json()["detail"]
    assert "invalid or empty" in detail
    assert "JSON object" in detail
    assert "retry" in detail.lower()
    assert "LM Studio" not in detail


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


def test_requirement_check_keeps_valid_rows_when_structured_cv_quotes_are_invalid(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    cv = (
        "education[1].degree: M.Sc. Informatik\n"
        "education[1].institution: Example University\n"
        "skills[1].name: Python\nskills[2].name: AWS\n"
        "languages[1].name: Deutsch\nlanguages[1].level: C1\n"
        "languages[2].name: Englisch\nlanguages[2].level: C2"
    )
    job = "Education.\nExpertise.\nLanguages.\nIdentifikation von Use Cases."
    rows = [
        {"requirement": "Education", "status": "supported", "job_quote": "Education.",
         "cv_quote": "M.Sc. Informatik\nExample University\n... Experienced engineer"},
        {"requirement": "Expertise", "status": "supported", "job_quote": "Expertise.",
         "cv_quote": "Python\n... AWS"},
        {"requirement": "Languages", "status": "supported", "job_quote": "Languages.",
         "cv_quote": "Deutsch\nC1\nEnglisch\nC2"},
        {"requirement": "Identifikation von Use Cases", "status": "not_mentioned",
         "job_quote": "Identifikation von Use Cases.", "cv_quote": None},
        {"requirement": "Degree", "status": "supported", "job_quote": "Education.",
         "cv_quote": "M.Sc. Informatik"},
        {"requirement": "Invalid category", "status": "invented",
         "job_quote": "Education.", "cv_quote": "M.Sc. Informatik"},
        {"requirement": "Missing fields"},
    ]
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs:
                        json.dumps({"requirements": rows}))
    response = client.post("/cv/check-requirements", json={
        "job_description": job, "cv_text": cv, "model": "test-model",
    })
    assert response.status_code == 200
    result = response.json()
    assert result["complete"] is False
    assert result["rejected_count"] == 5
    assert "quote" in result["warning"].lower()
    assert "contiguous" in result["warning"].lower()
    assert [row["requirement"] for row in result["requirements"]] == [
        "Identifikation von Use Cases", "Degree",
    ]
    assert result["requirements"][0]["status"] == "not_mentioned"
    assert result["requirements"][1]["cv_quote"] == "M.Sc. Informatik"
    assert "Example University" not in result["warning"]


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
    assert "Potential cause:" in response.json()["detail"]
    assert len(response.json()["detail"]) <= 280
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
