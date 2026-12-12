import json
import unittest
import urllib.error
import urllib.request

BASE = "http://127.0.0.1:8008"


def req(method: str, path: str, body=None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"} if body is not None else {}
    r = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8")
        return e.code, json.loads(raw) if raw else None


class TestFormfieldBackend(unittest.TestCase):
    def test_full_form_and_response_lifecycle(self):
        # 1. List forms
        status, forms = req("GET", "/api/forms")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(len(forms), 2)

        # 2. Create draft form
        status, created = req(
            "POST",
            "/api/forms",
            {
                "title": "Automated Test Form",
                "description": "Integration test",
                "questions": [
                    {
                        "id": "q1",
                        "type": "multiple_choice",
                        "title": "Choose path",
                        "required": True,
                        "options": ["Skip", "Continue"],
                        "logicRules": [{"answer": "Skip", "jumpToQuestionId": "q3"}],
                    },
                    {
                        "id": "q2",
                        "type": "short_text",
                        "title": "Skipped if Skip",
                        "required": True,
                        "options": [],
                    },
                    {
                        "id": "q3",
                        "type": "email",
                        "title": "Your email",
                        "required": True,
                        "options": [],
                    },
                ],
            },
        )
        self.assertEqual(status, 201)
        form_id = created["id"]
        slug = created["slug"]

        try:
            # 3. Draft form must not be publicly accessible
            status, _ = req("GET", f"/api/public/forms/{slug}")
            self.assertEqual(status, 404)

            # 4. Publish form
            status, published = req("POST", f"/api/forms/{form_id}/publish")
            self.assertEqual(status, 200)
            self.assertEqual(published["status"], "published")

            # 5. Public form now accessible
            status, pub = req("GET", f"/api/public/forms/{slug}")
            self.assertEqual(status, 200)
            self.assertEqual(pub["id"], form_id)

            # 6. Validation rejects invalid email
            status, _ = req(
                "POST",
                f"/api/public/forms/{slug}/responses",
                {"answers": {"q1": "Skip", "q3": "not-an-email"}},
            )
            self.assertEqual(status, 422)

            # 7. Valid response with logic skip (q2 skipped) succeeds
            status, resp = req(
                "POST",
                f"/api/public/forms/{slug}/responses",
                {"answers": {"q1": "Skip", "q3": "qa@example.com"}},
            )
            self.assertEqual(status, 201)
            self.assertEqual(resp["formId"], form_id)

            # 8. Verify response stored in results
            status, results = req("GET", f"/api/forms/{form_id}/responses")
            self.assertEqual(status, 200)
            self.assertEqual(len(results["responses"]), 1)
            self.assertEqual(results["responses"][0]["answers"]["q3"], "qa@example.com")
        finally:
            req("DELETE", f"/api/forms/{form_id}")

    def test_contacts_persistence(self):
        status, c = req(
            "POST",
            "/api/contacts",
            {"name": "Test Contact", "email": "contact@example.com", "source": "manual"},
        )
        self.assertEqual(status, 201)
        cid = c["id"]
        try:
            status, contacts = req("GET", "/api/contacts")
            self.assertEqual(status, 200)
            self.assertTrue(any(item["id"] == cid for item in contacts))
        finally:
            status, _ = req("DELETE", f"/api/contacts/{cid}")
            self.assertEqual(status, 200)


if __name__ == "__main__":
    unittest.main()
