import os
import json
import unittest
import urllib.error
import urllib.request

BASE = os.environ.get("FORMFIELD_TEST_API", "http://127.0.0.1:8008").rstrip("/")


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

    def test_eight_mandatory_types_and_server_validation(self):
        status, created = req(
            "POST",
            "/api/forms",
            {
                "title": "All 8 Mandatory Types",
                "questions": [
                    {"id": "q_short", "type": "short_text", "title": "Short", "required": True, "options": []},
                    {"id": "q_long", "type": "long_text", "title": "Long", "required": False, "options": []},
                    {"id": "q_mc", "type": "multiple_choice", "title": "MC", "required": True, "options": ["Alpha", "Beta"]},
                    {"id": "q_dd", "type": "multiple_choice", "variant": "dropdown", "title": "Dropdown", "required": True, "options": ["Opt1", "Opt2"]},
                    {"id": "q_email", "type": "email", "title": "Email", "required": True, "options": []},
                    {"id": "q_num", "type": "number", "title": "Num", "required": True, "options": []},
                    {"id": "q_yn", "type": "yes_no", "title": "YN", "required": True, "options": ["Yes", "No"]},
                    {"id": "q_rate", "type": "rating", "title": "Rate", "required": True, "options": ["1", "2", "3", "4", "5"], "scaleMin": 1, "scaleMax": 5},
                ],
            },
        )
        self.assertEqual(status, 201)
        fid = created["id"]
        slug = created["slug"]
        try:
            req("POST", f"/api/forms/{fid}/publish")
            base_valid = {
                "q_short": "Hello",
                "q_mc": "Alpha",
                "q_dd": "Opt1",
                "q_email": "valid@example.com",
                "q_num": "42",
                "q_yn": "Yes",
                "q_rate": "5",
            }
            # Whitespace-only required fails
            bad = dict(base_valid, q_short="   ")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": bad})[0], 422)
            # Invalid number fails
            bad = dict(base_valid, q_num="abc")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": bad})[0], 422)
            # Out-of-range rating fails
            bad = dict(base_valid, q_rate="9")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": bad})[0], 422)
            # Invalid yes/no fails
            bad = dict(base_valid, q_yn="Maybe")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": bad})[0], 422)
            # Invalid MC option fails
            bad = dict(base_valid, q_mc="Fabricated")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": bad})[0], 422)
            # Valid submission succeeds (with formula-like long_text for CSV test)
            good = dict(base_valid, q_long="=1+1")
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": good})[0], 201)

            # CSV formula injection neutralized
            with urllib.request.urlopen(f"{BASE}/api/forms/{fid}/responses.csv", timeout=5) as csv_resp:
                csv_text = csv_resp.read().decode("utf-8")
                self.assertIn("'=1+1", csv_text)

            # Unpublish blocks new submissions while preserving existing response
            req("PUT", f"/api/forms/{fid}", {"status": "draft"})
            self.assertEqual(req("POST", f"/api/public/forms/{slug}/responses", {"answers": base_valid})[0], 404)
            st, res_data = req("GET", f"/api/forms/{fid}/responses")
            self.assertEqual(st, 200)
            self.assertEqual(len(res_data["responses"]), 1)
        finally:
            req("DELETE", f"/api/forms/{fid}")

    def test_duplicate_remaps_ids_and_mcp_rpc(self):
        status, orig = req(
            "POST",
            "/api/forms",
            {
                "title": "Dup Source",
                "questions": [
                    {"id": "src-q1", "type": "short_text", "title": "Q1", "required": False, "options": [], "alwaysGoTo": "src-q2"},
                    {"id": "src-q2", "type": "short_text", "title": "Q2", "required": False, "options": []},
                ],
            },
        )
        self.assertEqual(status, 201)
        orig_id = orig["id"]
        dup_id = None
        try:
            st, dup = req("POST", f"/api/forms/{orig_id}/duplicate")
            self.assertEqual(st, 201)
            dup_id = dup["id"]
            self.assertNotEqual(dup_id, orig_id)
            self.assertNotEqual(dup["slug"], orig["slug"])
            self.assertNotEqual(dup["questions"][0]["id"], "src-q1")
            self.assertEqual(dup["questions"][0]["alwaysGoTo"], dup["questions"][1]["id"])
        finally:
            req("DELETE", f"/api/forms/{orig_id}")
            if dup_id:
                req("DELETE", f"/api/forms/{dup_id}")

        st, info = req("GET", "/api/mcp")
        self.assertEqual(st, 200)
        self.assertEqual(info["name"], "formfield-mcp")
        st, rpc = req("POST", "/api/mcp", {"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": {}})
        self.assertEqual(st, 200)
        self.assertGreaterEqual(len(rpc["result"]["tools"]), 6)


if __name__ == "__main__":
    unittest.main()
