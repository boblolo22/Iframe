from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Cookie
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, HttpUrl
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"
SESSION_DAYS = 7


# ============ MODELS ============
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Folder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    color: Optional[str] = "#00ffff"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class FolderCreate(BaseModel):
    name: str
    color: Optional[str] = "#00ffff"


class FolderUpdate(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None


class IframeItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    url: str
    description: Optional[str] = ""
    folder_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class IframeCreate(BaseModel):
    title: str
    url: str
    description: Optional[str] = ""
    folder_id: Optional[str] = None


class IframeUpdate(BaseModel):
    title: Optional[str] = None
    url: Optional[str] = None
    description: Optional[str] = None
    folder_id: Optional[str] = None


class SessionRequest(BaseModel):
    session_id: str


# ============ AUTH HELPERS ============
async def get_current_user(request: Request) -> User:
    """Read session_token from cookie first, then Authorization header fallback."""
    token = request.cookies.get("session_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")

    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")

    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    if isinstance(user_doc.get("created_at"), str):
        user_doc["created_at"] = datetime.fromisoformat(user_doc["created_at"])
    return User(**user_doc)


# ============ AUTH ROUTES ============
@api_router.post("/auth/session")
async def create_session(payload: SessionRequest, response: Response):
    """Exchange Emergent session_id for our session_token cookie."""
    async with httpx.AsyncClient(timeout=15.0) as http_client:
        r = await http_client.get(
            EMERGENT_AUTH_URL,
            headers={"X-Session-ID": payload.session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session_id")
    data = r.json()
    email = data["email"]
    name = data["name"]
    picture = data.get("picture")
    session_token = data["session_token"]

    # Upsert user
    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )

    return {"user_id": user_id, "email": email, "name": name, "picture": picture}


@api_router.get("/auth/me")
async def auth_me(user: User = Depends(get_current_user)):
    return user.model_dump()


@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"ok": True}


# ============ FOLDER ROUTES ============
@api_router.get("/folders", response_model=List[Folder])
async def list_folders(user: User = Depends(get_current_user)):
    docs = await db.folders.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    for d in docs:
        if isinstance(d.get("created_at"), str):
            d["created_at"] = datetime.fromisoformat(d["created_at"])
    return [Folder(**d) for d in docs]


@api_router.post("/folders", response_model=Folder)
async def create_folder(payload: FolderCreate, user: User = Depends(get_current_user)):
    folder = Folder(user_id=user.user_id, name=payload.name, color=payload.color or "#00ffff")
    doc = folder.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.folders.insert_one(doc)
    return folder


@api_router.patch("/folders/{folder_id}", response_model=Folder)
async def update_folder(folder_id: str, payload: FolderUpdate, user: User = Depends(get_current_user)):
    update = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    res = await db.folders.update_one(
        {"id": folder_id, "user_id": user.user_id}, {"$set": update}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Folder not found")
    doc = await db.folders.find_one({"id": folder_id, "user_id": user.user_id}, {"_id": 0})
    if isinstance(doc.get("created_at"), str):
        doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return Folder(**doc)


@api_router.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, user: User = Depends(get_current_user)):
    res = await db.folders.delete_one({"id": folder_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Folder not found")
    # Detach iframes from this folder
    await db.iframes.update_many(
        {"user_id": user.user_id, "folder_id": folder_id},
        {"$set": {"folder_id": None}},
    )
    return {"ok": True}


# ============ IFRAME ROUTES ============
@api_router.get("/iframes", response_model=List[IframeItem])
async def list_iframes(folder_id: Optional[str] = None, user: User = Depends(get_current_user)):
    query = {"user_id": user.user_id}
    if folder_id == "none":
        query["folder_id"] = None
    elif folder_id:
        query["folder_id"] = folder_id
    docs = await db.iframes.find(query, {"_id": 0}).sort("created_at", -1).to_list(2000)
    for d in docs:
        if isinstance(d.get("created_at"), str):
            d["created_at"] = datetime.fromisoformat(d["created_at"])
    return [IframeItem(**d) for d in docs]


@api_router.post("/iframes", response_model=IframeItem)
async def create_iframe(payload: IframeCreate, user: User = Depends(get_current_user)):
    if payload.folder_id:
        f = await db.folders.find_one({"id": payload.folder_id, "user_id": user.user_id}, {"_id": 0})
        if not f:
            raise HTTPException(status_code=400, detail="Folder not found")
    item = IframeItem(
        user_id=user.user_id,
        title=payload.title.strip(),
        url=payload.url.strip(),
        description=(payload.description or "").strip(),
        folder_id=payload.folder_id,
    )
    doc = item.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.iframes.insert_one(doc)
    return item


@api_router.get("/iframes/{iframe_id}", response_model=IframeItem)
async def get_iframe(iframe_id: str, user: User = Depends(get_current_user)):
    doc = await db.iframes.find_one({"id": iframe_id, "user_id": user.user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Iframe not found")
    if isinstance(doc.get("created_at"), str):
        doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return IframeItem(**doc)


@api_router.patch("/iframes/{iframe_id}", response_model=IframeItem)
async def update_iframe(iframe_id: str, payload: IframeUpdate, user: User = Depends(get_current_user)):
    update = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "folder_id" in update and update["folder_id"]:
        f = await db.folders.find_one({"id": update["folder_id"], "user_id": user.user_id}, {"_id": 0})
        if not f:
            raise HTTPException(status_code=400, detail="Folder not found")
    res = await db.iframes.update_one(
        {"id": iframe_id, "user_id": user.user_id}, {"$set": update}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Iframe not found")
    doc = await db.iframes.find_one({"id": iframe_id, "user_id": user.user_id}, {"_id": 0})
    if isinstance(doc.get("created_at"), str):
        doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return IframeItem(**doc)


@api_router.delete("/iframes/{iframe_id}")
async def delete_iframe(iframe_id: str, user: User = Depends(get_current_user)):
    res = await db.iframes.delete_one({"id": iframe_id, "user_id": user.user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Iframe not found")
    return {"ok": True}


@api_router.get("/")
async def root():
    return {"message": "Iframe Vault API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
