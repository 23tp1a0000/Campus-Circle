import pytest

from src.services.storage.local_storage import LocalStorageService


def test_local_storage_upload_download_and_delete(tmp_path):
    storage = LocalStorageService(str(tmp_path / "private"))
    storage.upload(b"image-bytes", "verification/user/id.jpg", "image/jpeg")

    assert storage.download("verification/user/id.jpg") == b"image-bytes"
    storage.delete("verification/user/id.jpg")
    with pytest.raises(FileNotFoundError):
        storage.download("verification/user/id.jpg")


@pytest.mark.parametrize("key", ["../outside", "/absolute", "a/../outside", "a\\outside", ""])
def test_local_storage_rejects_unsafe_keys(tmp_path, key):
    storage = LocalStorageService(str(tmp_path / "private"))

    with pytest.raises(ValueError):
        storage.download(key)
