from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.core.config import settings
from app.db.session import init_db
from app.api.v1.api import api_router

app = FastAPI(title="Home Media Server", version="1.0.0")

# Wide-open CORS for local network use (admin panel + TV app hit this directly
# during dev; Nginx also adds CORS headers for the static /media files).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


import socket
from zeroconf.asyncio import AsyncZeroconf, AsyncServiceInfo

azc = None

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('10.255.255.255', 1))
        return s.getsockname()[0]
    except Exception:
        return '127.0.0.1'
    finally:
        s.close()

@app.on_event("startup")
async def on_startup():
    global azc
    await init_db()
    
    # Start mDNS
    azc = AsyncZeroconf()
    ip = get_local_ip()
    info = AsyncServiceInfo(
        "_http._tcp.local.",
        "HomeServer._http._tcp.local.",
        addresses=[socket.inet_aton(ip)],
        port=80,
        server="homeserver.local."
    )
    await azc.async_register_service(info)

@app.on_event("shutdown")
async def on_shutdown():
    global azc
    if azc:
        await azc.async_unregister_all_services()
        await azc.async_close()


@app.get("/")
async def health_check():
    return {"status": "ok", "service": "home-media-server-api"}


@app.get("/images/{filename}")
async def get_image(filename: str):
    if ".." in Path(filename).parts:
        raise HTTPException(404, "invalid image path")

    image_path = Path(settings.IMAGES_DIR) / filename
    if not image_path.is_file():
        raise HTTPException(404, "image not found")

    return FileResponse(image_path)

