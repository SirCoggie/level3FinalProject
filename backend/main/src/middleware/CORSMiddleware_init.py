import os
from fastapi.middleware.cors import CORSMiddleware

DEFAULT_ORIGINS = [
    "https://dnd-final-project.vercel.app",
    "http://localhost:5173",
]


def middleware(app):
    extra = os.getenv("CORS_ORIGINS", "")
    origins = DEFAULT_ORIGINS + [o.strip().rstrip("/") for o in extra.split(",") if o.strip()]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"]
    )
