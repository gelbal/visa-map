# ABOUTME: Checks the sources manifest and the raw files it pins.
# ABOUTME: The network test downloads one small pinned source again and compares its hash.
import gzip
import hashlib

import pytest

from pipeline import fetch


def test_every_source_is_documented():
    required = {"id", "file", "url", "date", "license", "sha256"}
    for source in fetch.load_manifest():
        assert required <= source.keys(), source["id"]


def test_github_sources_are_pinned_to_a_full_commit():
    for source in fetch.load_manifest():
        if "githubusercontent" in source["url"]:
            assert len(source["commit"]) == 40
            assert source["commit"] in source["url"]


def test_stored_raw_files_match_their_pinned_hash():
    for source in fetch.load_manifest():
        text = fetch.read_raw(source["id"])
        assert hashlib.sha256(text.encode()).hexdigest() == source["sha256"], source["id"]


def test_raw_archives_carry_no_timestamp():
    for source in fetch.load_manifest():
        header = (fetch.RAW_DIR / source["file"]).read_bytes()[:10]
        assert header[4:8] == bytes(4), source["id"]


def test_store_rejects_content_that_does_not_match_the_pin(tmp_path):
    source = fetch.load_manifest()[0]
    with pytest.raises(ValueError, match="does not match"):
        fetch.store(source, "something else", tmp_path)
    assert list(tmp_path.iterdir()) == []


@pytest.mark.network
def test_downloading_a_pinned_source_reproduces_the_stored_file(tmp_path):
    source = next(s for s in fetch.load_manifest() if s["id"] == "passport-index-2018-01-09")
    fetch.store(source, fetch.download(source), tmp_path)
    assert gzip.decompress((tmp_path / source["file"]).read_bytes()).decode() == fetch.read_raw(source["id"])
