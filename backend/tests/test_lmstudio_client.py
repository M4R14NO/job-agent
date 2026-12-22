import httpx
import pytest
from fastapi.testclient import TestClient

from app import main
from app.services import lmstudio_client


client = TestClient(main.app)


@pytest.mark.parametrize("api_key", ["test-api-key", None, ""])
def test_model_and_embedding_requests_use_configured_api_key(monkeypatch, api_key):
    if api_key is None:
        monkeypatch.delenv("LMSTUDIO_API_KEY", raising=False)
    else:
        monkeypatch.setenv("LMSTUDIO_API_KEY", api_key)

    requests = []

    def handle_request(request):
        requests.append(request)
        if request.url.path == "/v1/models":
            return httpx.Response(200, json={"data": [{"id": "test-model"}]})
        return httpx.Response(200, json={"data": [{"embedding": [0.1, 0.2]}]})

    client_class = httpx.Client
    transport = httpx.MockTransport(handle_request)
    monkeypatch.setattr(
        lmstudio_client.httpx,
        "Client",
        lambda **kwargs: client_class(transport=transport, **kwargs),
    )

    assert lmstudio_client.list_models() == ["test-model"]
    assert lmstudio_client.create_embeddings(["hello"]) == [[0.1, 0.2]]
    expected_auth = f"Bearer {api_key}" if api_key else None
    assert [request.headers.get("authorization") for request in requests] == [
        expected_auth,
        expected_auth,
    ]


def test_models_endpoint_uses_configured_chat_model(monkeypatch):
    monkeypatch.setenv("LMSTUDIO_DEFAULT_MODEL", "chat-model")
    monkeypatch.setattr(main, "list_models", lambda: ["embedding-model", "chat-model"])

    response = client.get("/models")

    assert response.status_code == 200
    assert response.json() == {
        "models": ["embedding-model", "chat-model"],
        "default_model": "chat-model",
    }


def test_models_endpoint_uses_single_model_when_default_is_not_configured(monkeypatch):
    monkeypatch.delenv("LMSTUDIO_DEFAULT_MODEL", raising=False)
    monkeypatch.setattr(main, "list_models", lambda: ["local-model"])

    response = client.get("/models")

    assert response.status_code == 200
    assert response.json()["default_model"] == "local-model"


@pytest.mark.parametrize(
    ("configured", "models"),
    [("", []), ("", ["embedding-model", "chat-model"]), ("missing", ["chat-model"])],
)
def test_models_endpoint_rejects_missing_or_invalid_default(monkeypatch, configured, models):
    monkeypatch.setenv("LMSTUDIO_DEFAULT_MODEL", configured)
    monkeypatch.setattr(main, "list_models", lambda: models)

    response = client.get("/models")

    assert response.status_code == 503
    assert "LMSTUDIO_DEFAULT_MODEL" in response.json()["detail"]
