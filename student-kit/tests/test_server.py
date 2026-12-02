from server import app


def test_health():
    response = app.test_client().get("/health")
    assert response.get_json() == {"ok": True, "version": 1}


def test_cors_allows_the_app_and_local_network():
    # The browser asks first (preflight), the answer must allow the app and the local network
    response = app.test_client().options(
        "/labs/incidence_matrix/run",
        headers={
            "Origin": "https://nicolas-droppa.github.io",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
            "Access-Control-Request-Private-Network": "true",
        },
    )
    assert response.headers["Access-Control-Allow-Origin"] == "https://nicolas-droppa.github.io"
    assert response.headers.getlist("Access-Control-Allow-Private-Network") == ["true"]


def test_cors_refuses_other_sites():
    response = app.test_client().get("/health", headers={"Origin": "https://evil.example"})
    assert "Access-Control-Allow-Origin" not in response.headers


def test_bad_lab_name_is_refused():
    response = app.test_client().post("/labs/..%2Fx/run", json={"function": "f", "net": {}})
    assert response.status_code in (400, 404)
