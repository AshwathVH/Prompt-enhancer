import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from llm.client import LlamaServerError


class PromptApiTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    @patch("main.llama_client.enhance_prompt", return_value="Enhanced prompt")
    def test_enhance_returns_original_and_enhanced_prompts(self, enhance):
        response = self.client.post("/enhance", json={"prompt": "create a website for farmers"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "original_prompt": "create a website for farmers",
                "enhanced_prompt": "Enhanced prompt",
            },
        )
        enhance.assert_called_once_with("create a website for farmers")

    def test_empty_prompt_is_rejected(self):
        response = self.client.post("/enhance", json={"prompt": "  "})

        self.assertEqual(response.status_code, 422)

    @patch("main.llama_client.enhance_prompt", return_value="Long prompt enhanced")
    def test_long_prompt_is_accepted(self, enhance):
        prompt = "Build a useful local app. " * 500

        response = self.client.post("/enhance", json={"prompt": prompt})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["original_prompt"], prompt)
        enhance.assert_called_once_with(prompt)

    @patch("main.llama_client.enhance_prompt", side_effect=LlamaServerError("llama-server unavailable"))
    def test_llama_failure_returns_service_unavailable(self, _enhance):
        response = self.client.post("/enhance", json={"prompt": "write a story"})

        self.assertEqual(response.status_code, 503)
        self.assertIn("llama-server unavailable", response.json()["detail"])

    @patch("main.llama_client.health", return_value={"status": "ok"})
    def test_health_reports_llama_status(self, _health):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"backend": "ok", "llama": {"status": "ok"}})

    @patch("main.llama_client.health", side_effect=LlamaServerError("llama-server unavailable"))
    def test_health_reports_unavailable_llama(self, _health):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 503)

    @patch("main.llama_client.enhance_prompt", side_effect=["First result", "Second result"])
    def test_consecutive_requests_are_independent(self, enhance):
        first = self.client.post("/enhance", json={"prompt": "first"})
        second = self.client.post("/enhance", json={"prompt": "second"})

        self.assertEqual(first.json()["enhanced_prompt"], "First result")
        self.assertEqual(second.json()["enhanced_prompt"], "Second result")
        self.assertEqual(enhance.call_count, 2)

    def test_vite_origin_is_allowed_by_cors(self):
        response = self.client.options(
            "/enhance",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://localhost:5173",
        )

    def test_private_network_vite_origin_is_allowed_by_cors(self):
        response = self.client.options(
            "/enhance",
            headers={
                "Origin": "http://192.168.1.42:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://192.168.1.42:5173",
        )

    @patch("main.analyze_prompt")
    def test_analyze_passes_only_the_enhanced_prompt_to_nlp(self, analyze):
        analyze.return_value = {
            "entities": [],
            "key_values": {
                "intent": None,
                "task": None,
                "domain": None,
                "goal": None,
                "target_audience": [],
                "technologies": [],
                "programming_languages": [],
                "frameworks": [],
                "databases": [],
                "features": [],
                "constraints": [],
                "output_requirements": [],
                "output_format": None,
                "platform": None,
                "location": [],
                "other_requirements": [],
            },
        }

        response = self.client.post(
            "/analyze",
            json={"enhanced_prompt": "Use the enhanced instructions."},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["enhanced_prompt"], "Use the enhanced instructions.")
        analyze.assert_called_once_with("Use the enhanced instructions.")

    def test_analyze_rejects_raw_prompt_field(self):
        response = self.client.post(
            "/analyze",
            json={
                "enhanced_prompt": "Enhanced text",
                "prompt": "Raw user text",
            },
        )

        self.assertEqual(response.status_code, 422)

    def test_analyze_rejects_empty_enhanced_prompt(self):
        response = self.client.post("/analyze", json={"enhanced_prompt": "  "})

        self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()