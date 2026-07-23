import os
import httpx

TIMEOUT = 15.0

async def download_external_image(url: str, filename: str, output_dir: str) -> str:
    """Downloads an image from any absolute URL to output_dir/filename.
    Returns the local path written, or '' if there was nothing to download or it failed."""
    if not url:
        return ""

    os.makedirs(output_dir, exist_ok=True)
    local_path = os.path.join(output_dir, filename)

    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            with open(local_path, "wb") as f:
                f.write(resp.content)
        return local_path
    except Exception as e:
        print(f"Failed to download image {url}: {e}")
        return ""
