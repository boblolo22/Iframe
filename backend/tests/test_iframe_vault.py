"""End-to-end backend API tests for Iframe Vault.
Covers auth (via seeded MongoDB session), folders CRUD, iframes CRUD,
folder deletion detach behavior, validation errors, _id exclusion, and user isolation.
"""
import os
import time
import uuid
import pytest
import requests
from pymongo import MongoClient
from datetime import datetime, timezone, timedelta

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://iframe-storage.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "test_database")


def _seed_user(suffix=""):
    mc = MongoClient(MONGO_URL)
    db = mc[DB_NAME]
    ts = str(int(time.time() * 1000)) + suffix
    user_id = f"user_test{ts}"
    session_token = f"test_session_{ts}_{uuid.uuid4().hex[:6]}"
    email = f"tester+{ts}@example.com"
    db.users.insert_one({
        "user_id": user_id, "email": email, "name": f"Test {ts}",
        "picture": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    db.user_sessions.insert_one({
        "user_id": user_id, "session_token": session_token,
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    mc.close()
    return user_id, session_token, email


@pytest.fixture(scope="module")
def primary_user():
    user_id, token, email = _seed_user()
    yield {"user_id": user_id, "token": token, "email": email}
    # cleanup
    mc = MongoClient(MONGO_URL); db = mc[DB_NAME]
    db.users.delete_one({"user_id": user_id})
    db.user_sessions.delete_many({"user_id": user_id})
    db.folders.delete_many({"user_id": user_id})
    db.iframes.delete_many({"user_id": user_id})
    mc.close()


@pytest.fixture(scope="module")
def secondary_user():
    user_id, token, email = _seed_user(suffix="b")
    yield {"user_id": user_id, "token": token, "email": email}
    mc = MongoClient(MONGO_URL); db = mc[DB_NAME]
    db.users.delete_one({"user_id": user_id})
    db.user_sessions.delete_many({"user_id": user_id})
    db.folders.delete_many({"user_id": user_id})
    db.iframes.delete_many({"user_id": user_id})
    mc.close()


def _h(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ============ AUTH ============
class TestAuth:
    def test_me_no_token_returns_401(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_invalid_token_returns_401(self):
        r = requests.get(f"{API}/auth/me", headers={"Authorization": "Bearer invalid_xyz"})
        assert r.status_code == 401

    def test_me_with_valid_token(self, primary_user):
        r = requests.get(f"{API}/auth/me", headers=_h(primary_user["token"]))
        assert r.status_code == 200
        data = r.json()
        assert data["user_id"] == primary_user["user_id"]
        assert data["email"] == primary_user["email"]
        assert "_id" not in data

    def test_logout(self, primary_user):
        # Use a separate session so we don't kill the module fixture token
        u, tok, _ = _seed_user(suffix="lo")
        r = requests.post(f"{API}/auth/logout", cookies={"session_token": tok})
        assert r.status_code == 200
        # token should now be invalid
        r2 = requests.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r2.status_code == 401
        mc = MongoClient(MONGO_URL); mc[DB_NAME].users.delete_one({"user_id": u}); mc.close()


# ============ FOLDERS ============
class TestFolders:
    def test_create_list_update_delete(self, primary_user):
        h = _h(primary_user["token"])
        # Create
        r = requests.post(f"{API}/folders", headers=h, json={"name": "TEST_Folder_A", "color": "#ff00ff"})
        assert r.status_code == 200, r.text
        folder = r.json()
        assert folder["name"] == "TEST_Folder_A"
        assert folder["color"] == "#ff00ff"
        assert folder["user_id"] == primary_user["user_id"]
        assert "_id" not in folder
        fid = folder["id"]

        # List
        r = requests.get(f"{API}/folders", headers=h)
        assert r.status_code == 200
        ids = [f["id"] for f in r.json()]
        assert fid in ids
        for f in r.json():
            assert "_id" not in f

        # Update
        r = requests.patch(f"{API}/folders/{fid}", headers=h, json={"name": "TEST_Folder_A2"})
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Folder_A2"

        # Update with no fields
        r = requests.patch(f"{API}/folders/{fid}", headers=h, json={})
        assert r.status_code == 400

        # Update non-existent
        r = requests.patch(f"{API}/folders/nonexistent_id", headers=h, json={"name": "x"})
        assert r.status_code == 404

        # Delete
        r = requests.delete(f"{API}/folders/{fid}", headers=h)
        assert r.status_code == 200
        # Delete again -> 404
        r = requests.delete(f"{API}/folders/{fid}", headers=h)
        assert r.status_code == 404

    def test_folders_require_auth(self):
        r = requests.get(f"{API}/folders")
        assert r.status_code == 401


# ============ IFRAMES ============
class TestIframes:
    def test_full_iframe_lifecycle(self, primary_user):
        h = _h(primary_user["token"])

        # Create folder for assignment
        rf = requests.post(f"{API}/folders", headers=h, json={"name": "TEST_FolderX"})
        assert rf.status_code == 200
        folder_id = rf.json()["id"]

        # Create iframe with folder
        payload = {"title": "TEST Wiki", "url": "https://en.wikipedia.org/wiki/HTML",
                   "description": "html ref", "folder_id": folder_id}
        r = requests.post(f"{API}/iframes", headers=h, json=payload)
        assert r.status_code == 200, r.text
        item = r.json()
        assert item["title"] == "TEST Wiki"
        assert item["folder_id"] == folder_id
        assert item["user_id"] == primary_user["user_id"]
        assert "_id" not in item
        iid = item["id"]

        # GET single
        r = requests.get(f"{API}/iframes/{iid}", headers=h)
        assert r.status_code == 200
        assert r.json()["id"] == iid

        # Create iframe without folder
        r = requests.post(f"{API}/iframes", headers=h,
                          json={"title": "TEST NoFolder", "url": "https://example.com"})
        assert r.status_code == 200
        iid2 = r.json()["id"]
        assert r.json()["folder_id"] is None

        # Invalid folder_id => 400
        r = requests.post(f"{API}/iframes", headers=h,
                          json={"title": "TEST Bad", "url": "https://example.com",
                                "folder_id": "non-existent-folder"})
        assert r.status_code == 400

        # List all
        r = requests.get(f"{API}/iframes", headers=h)
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert iid in ids and iid2 in ids
        for x in r.json():
            assert "_id" not in x

        # Filter by folder_id
        r = requests.get(f"{API}/iframes", headers=h, params={"folder_id": folder_id})
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert iid in ids and iid2 not in ids

        # Filter folder_id=none
        r = requests.get(f"{API}/iframes", headers=h, params={"folder_id": "none"})
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert iid2 in ids and iid not in ids

        # Patch
        r = requests.patch(f"{API}/iframes/{iid}", headers=h, json={"title": "TEST Wiki Updated"})
        assert r.status_code == 200
        assert r.json()["title"] == "TEST Wiki Updated"
        # GET to verify persistence
        r = requests.get(f"{API}/iframes/{iid}", headers=h)
        assert r.json()["title"] == "TEST Wiki Updated"

        # Patch with bad folder_id => 400
        r = requests.patch(f"{API}/iframes/{iid}", headers=h, json={"folder_id": "nope"})
        assert r.status_code == 400

        # Patch with empty body => 400
        r = requests.patch(f"{API}/iframes/{iid}", headers=h, json={})
        assert r.status_code == 400

        # Delete iframe
        r = requests.delete(f"{API}/iframes/{iid2}", headers=h)
        assert r.status_code == 200
        r = requests.get(f"{API}/iframes/{iid2}", headers=h)
        assert r.status_code == 404

        # Folder delete -> detach iframes
        r = requests.delete(f"{API}/folders/{folder_id}", headers=h)
        assert r.status_code == 200
        r = requests.get(f"{API}/iframes/{iid}", headers=h)
        assert r.status_code == 200
        assert r.json()["folder_id"] is None

        # Cleanup remaining
        requests.delete(f"{API}/iframes/{iid}", headers=h)

    def test_iframe_requires_auth(self):
        r = requests.get(f"{API}/iframes")
        assert r.status_code == 401
        r = requests.post(f"{API}/iframes", json={"title": "x", "url": "https://x.com"})
        assert r.status_code == 401


# ============ ISOLATION ============
class TestIsolation:
    def test_user_b_cannot_see_user_a_iframes(self, primary_user, secondary_user):
        ha = _h(primary_user["token"])
        hb = _h(secondary_user["token"])

        r = requests.post(f"{API}/iframes", headers=ha,
                          json={"title": "TEST_Private_A", "url": "https://a.example.com"})
        assert r.status_code == 200
        a_iid = r.json()["id"]

        # B lists - should not contain A's
        r = requests.get(f"{API}/iframes", headers=hb)
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert a_iid not in ids

        # B GETs A's iframe directly => 404
        r = requests.get(f"{API}/iframes/{a_iid}", headers=hb)
        assert r.status_code == 404

        # B PATCHes A's iframe => 404
        r = requests.patch(f"{API}/iframes/{a_iid}", headers=hb, json={"title": "hijack"})
        assert r.status_code == 404

        # B DELETEs A's iframe => 404
        r = requests.delete(f"{API}/iframes/{a_iid}", headers=hb)
        assert r.status_code == 404

        # cleanup
        requests.delete(f"{API}/iframes/{a_iid}", headers=ha)

    def test_user_b_cannot_use_user_a_folder(self, primary_user, secondary_user):
        ha = _h(primary_user["token"])
        hb = _h(secondary_user["token"])
        r = requests.post(f"{API}/folders", headers=ha, json={"name": "TEST_PrivFolder_A"})
        assert r.status_code == 200
        a_fid = r.json()["id"]

        # B creating iframe with A's folder_id => 400
        r = requests.post(f"{API}/iframes", headers=hb,
                          json={"title": "TEST x", "url": "https://x.com", "folder_id": a_fid})
        assert r.status_code == 400

        requests.delete(f"{API}/folders/{a_fid}", headers=ha)
