import json
import pytest

from fastapi.testclient import TestClient

from app import main
from app.services import lmstudio_client


client = TestClient(main.app)


@pytest.mark.parametrize("supported,language_ok,status", [(True, True, 200), (False, True, 502), (True, False, 502)])
def test_guided_translation_checks_only_supplied_facts(monkeypatch, supported, language_ok, status):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    calls = []

    def completion(**kwargs):
        calls.append(kwargs["messages"])
        if len(calls) == 1:
            return json.dumps({"suggestion": "Fine-tuned transformer models.", "reason": "Describes training."})
        return "```json\n" + json.dumps({"supported": supported, "correct_language": language_ok}) + "\n```"

    monkeypatch.setattr(lmstudio_client, "chat_completion", completion)
    response = client.post("/cv/suggest-section", json={
        "model": "test", "text": "", "section": "New bullet", "experience": "Transformermodelle angepasst",
        "requirement": "Train GPT", "output_language": "English", "previous_suggestion": "Earlier version",
    })
    assert response.status_code == status
    assert "english" in calls[0][0]["content"]
    assert "GPT" not in calls[1][1]["content"]
    assert "Earlier version" in calls[0][1]["content"]
    assert "Earlier version" not in calls[1][1]["content"]


@pytest.mark.parametrize("text", ["Built Python APIs.", ""])
def test_requirement_context_is_not_evidence_but_own_experience_is(monkeypatch, text):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    calls = []
    def completion(**kwargs):
        calls.append(json.loads(kwargs["messages"][-1]["content"]))
        return json.dumps({"suggestion": "Built Python APIs with Kubernetes.", "reason": "Uses supplied experience."})
    monkeypatch.setattr(lmstudio_client, "chat_completion", completion)
    payload = {
        "text": text, "section": "Summary", "model": "test-model",
        "requirement": "Kubernetes", "job_quote": "Operate Kubernetes.",
    }
    assert client.post("/cv/suggest-section", json=payload).status_code == (502 if text else 400)
    response = client.post("/cv/suggest-section", json={**payload, "experience": "Built Python APIs with Kubernetes."})
    assert response.status_code == 200
    assert calls[-1]["requirement"] == "Kubernetes"
    assert calls[-1]["job_quote"] == "Operate Kubernetes."
    assert calls[-1]["experience"] == "Built Python APIs with Kubernetes."


def test_section_suggestion_is_read_only_and_returns_wording_and_reason(monkeypatch):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: json.dumps({
        "suggestion": "Software engineer working with automation.",
        "reason": "Removes redundant wording without adding facts.",
    }))
    response = client.post("/cv/suggest-section", json={
        "text": "Experienced software engineer working with data and automation.",
        "section": "Summary", "model": "test-model",
    })
    assert response.status_code == 200
    assert response.json() == {
        "suggestion": "Software engineer working with automation.",
        "reason": "Removes redundant wording without adding facts.",
    }


@pytest.mark.parametrize("suggestion", [
    "Software engineer specializing in Kubernetes.",
    "Software engineer at Google.",
    "Software engineer with 10 years of experience.",
    "Increased automation by 200%.",
])
def test_section_suggestion_rejects_added_facts_without_persisting(monkeypatch, suggestion):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: json.dumps({
        "suggestion": suggestion, "reason": "More precise.",
    }))
    response = client.post("/cv/suggest-section", json={
        "text": "Software engineer working with data and automation.",
        "section": "Summary", "model": "test-model",
    })
    assert response.status_code == 502
    assert "retry" in response.json()["detail"].lower()
    assert "source" in response.json()["detail"].lower()
    assert len(response.json()["detail"]) <= 280


@pytest.mark.parametrize("content", [
    "not JSON", '{"suggestion": "", "reason": "Shorter."}',
    '{"suggestion": "Software engineer.", "reason": " "}',
    '{"suggestion": "Software engineer.", "reason": "Shorter.", "data": {}}',
])
def test_section_suggestion_rejects_invalid_output_and_can_retry(monkeypatch, content):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: content)
    payload = {"text": "Software engineer.", "section": "Summary", "model": "test-model"}
    assert client.post("/cv/suggest-section", json=payload).status_code == 502
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: json.dumps({
        "suggestion": "Software engineer.", "reason": "Already concise.",
    }))
    assert client.post("/cv/suggest-section", json=payload).status_code == 200


@pytest.mark.parametrize("field,label", [
    ("text", "Section text"), ("section", "Section"), ("model", "Model"),
])
def test_section_suggestion_validates_input_before_requesting_model(monkeypatch, field, label):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    def unexpected_call(**kwargs):
        pytest.fail("Missing input must not invoke the model")
    monkeypatch.setattr(lmstudio_client, "chat_completion", unexpected_call)
    payload = {"text": "Software engineer.", "section": "Summary", "model": "test-model", field: " "}
    response = client.post("/cv/suggest-section", json=payload)
    assert response.status_code == 400
    assert response.json()["detail"] == f"{label} is required"


def test_section_suggestion_requires_auth_and_surfaces_timeout(monkeypatch):
    payload = {"text": "Software engineer.", "section": "Summary", "model": "test-model"}
    monkeypatch.setenv("AUTH_ENABLED", "1")
    assert client.post("/cv/suggest-section", json=payload).status_code == 401
    monkeypatch.setenv("AUTH_ENABLED", "0")
    def timeout(**kwargs):
        raise TimeoutError("model timeout")
    monkeypatch.setattr(lmstudio_client, "chat_completion", timeout)
    response = client.post("/cv/suggest-section", json=payload)
    assert response.status_code == 504
    assert "retry" in response.json()["detail"].lower()


@pytest.mark.parametrize("text,suggestion", [
    ("Software engineer with no Kubernetes experience.", "Software engineer with Kubernetes experience."),
    ("Experienced C++ software engineer.", "Experienced C# software engineer."),
])
def test_section_suggestion_preserves_negation_and_symbolic_qualifications(monkeypatch, text, suggestion):
    monkeypatch.setenv("AUTH_ENABLED", "0")
    monkeypatch.setattr(lmstudio_client, "chat_completion", lambda **kwargs: json.dumps({
        "suggestion": suggestion, "reason": "Shorter.",
    }))
    response = client.post("/cv/suggest-section", json={
        "text": text,
        "section": "Summary", "model": "test-model",
    })
    assert response.status_code == 502
