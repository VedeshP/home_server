// Reserved endpoint for direct raw file serving (currently disabled)
// Uncomment to enable direct file access via Nginx /raw path
// from fastapi import APIRouter, Response
// from fastapi.responses import FileResponse
// import os
//
// router = APIRouter()
//
// @router.get("/raw/{file_path:path}")
// async def serve_raw_file(file_path: str):
//     # Assuming raw files are stored under /data directory inside Docker/container
//     full_path = os.path.join("/data", file_path)
//     if not os.path.isfile(full_path):
//         return Response(status_code=404, content="File not found")
//     return FileResponse(path=full_path, media_type="video/*")
