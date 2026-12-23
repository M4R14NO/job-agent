import json

from app.services import cv_storage
from app.schemas.search import CvCanonicalProfile


def test_copy_origin_survives_updates_and_source_deletion(tmp_path):
    store = cv_storage.CvProfileStore(tmp_path / "profiles.json")

    def save(profile_id, summary, **fields):
        return store.save_profile(CvCanonicalProfile(
            schema_version="v1", profile_id=profile_id, revision=0,
            data={"summary": summary}, **fields,
        ))

    save("base", "Base content")
    save("copy", "First content", parent_profile_id="base",
         lineage_root_profile_id="base", lineage_depth=1, branch_reason="duplicate")
    save("sibling", "Sibling content", parent_profile_id="base")
    save("follow-up", "Follow-up content", parent_profile_id="copy",
         lineage_root_profile_id="base", lineage_depth=2, branch_reason="job-tailor")
    save("copy", "Edited content", company="Renamed company",
         parent_profile_id="sibling", lineage_root_profile_id="sibling",
         lineage_depth=8, branch_reason="changed")

    reopened = cv_storage.CvProfileStore(store.path)
    copy = reopened.get_profile("copy")
    assert (copy.parent_profile_id, copy.lineage_root_profile_id,
            copy.lineage_depth, copy.branch_reason) == ("base", "base", 1, "duplicate")
    assert copy.company == "Renamed company"
    assert [reopened.get_profile(name).data.summary for name in
            ("base", "copy", "sibling", "follow-up")] == [
                "Base content", "Edited content", "Sibling content", "Follow-up content"]
    assert reopened.get_profile("follow-up").parent_profile_id == "copy"
    reopened.delete_profile("base")
    assert reopened.get_profile("copy").data.summary == "Edited content"
    save("copy", "Later content")
    assert store.get_profile("copy").parent_profile_id == "base"
    save("legacy-v2", "Legacy content")
    save("legacy-v2", "Updated legacy content", parent_profile_id="copy")
    assert store.get_profile("legacy-v2").parent_profile_id is None


def test_default_profile_store_falls_back_to_home_store_with_profiles(tmp_path, monkeypatch):
    runtime_store = tmp_path / "runtime" / "profiles" / "cv_profiles.json"
    runtime_store.parent.mkdir(parents=True, exist_ok=True)
    runtime_store.write_text('{"profiles": []}', encoding="utf-8")

    home = tmp_path / "home"
    home_store = home / ".job-agent" / "profiles" / "cv_profiles.json"
    home_store.parent.mkdir(parents=True, exist_ok=True)
    home_store.write_text(
        json.dumps({"profiles": [{"profile_id": "cv_latest"}]}),
        encoding="utf-8",
    )

    monkeypatch.setenv("CV_PROFILE_STORE", str(runtime_store))
    monkeypatch.delenv("CV_TMP_DIR", raising=False)
    monkeypatch.setattr(cv_storage, "_user_home", lambda: home)

    resolved = cv_storage._default_profile_store()

    assert resolved == str(home_store)


def test_default_profile_store_supports_directory_in_cv_profile_store(tmp_path, monkeypatch):
    directory = tmp_path / "profiles_dir"
    directory.mkdir(parents=True, exist_ok=True)

    monkeypatch.setenv("CV_PROFILE_STORE", str(directory))
    monkeypatch.delenv("CV_TMP_DIR", raising=False)

    resolved = cv_storage._default_profile_store()

    assert resolved == str(directory / "cv_profiles.json")
