"""Authentication and authorization routes."""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from typing import Optional
import uuid

from backend.database import get_db, User, UserRole


router = APIRouter(prefix="/api/auth", tags=["auth"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

session_store = {}


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def get_user(db: Session, username: str) -> Optional[User]:
    return db.query(User).filter(User.username == username, User.is_active == True).first()


def authenticate_user(db: Session, username: str, password: str) -> Optional[User]:
    user = get_user(db, username)
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


def create_session(user: User) -> str:
    session_id = str(uuid.uuid4())
    session_store[session_id] = {
        "user_id": user.id,
        "username": user.username,
        "role": user.role.value
    }
    return session_id


def get_session_user(request: Request, db: Session = Depends(get_db)) -> Optional[dict]:
    session_id = request.cookies.get("session_id")
    if not session_id or session_id not in session_store:
        return None
    session_data = session_store[session_id]
    return session_data


def get_current_user(request: Request, db: Session = Depends(get_db)) -> dict:
    user = get_session_user(request, db)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    return user


def get_current_annotator(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] not in [UserRole.annotator.value, UserRole.admin.value]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Annotator role required"
        )
    return user


def get_current_reviewer(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] not in [UserRole.reviewer.value, UserRole.admin.value]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Reviewer role required"
        )
    return user


def get_current_admin(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != UserRole.admin.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required"
        )
    return user


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool


class UserCreate(BaseModel):
    username: str
    password: str
    role: UserRole = UserRole.annotator


@router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    session_id = create_session(user)
    
    response = JSONResponse(content={
        "success": True,
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role.value
        }
    })
    response.set_cookie(
        key="session_id",
        value=session_id,
        httponly=True,
        max_age=86400,
        path="/"
    )
    return response


@router.post("/logout")
async def logout(request: Request):
    session_id = request.cookies.get("session_id")
    if session_id in session_store:
        del session_store[session_id]
    
    response = JSONResponse(content={"success": True})
    response.delete_cookie("session_id", path="/")
    return response


@router.get("/me", response_model=UserResponse)
async def get_me(user: Optional[dict] = Depends(get_session_user)):
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated"
        )
    return user


@router.post("/users", response_model=UserResponse)
async def create_user(user: UserCreate, db: Session = Depends(get_db), current_user: dict = Depends(get_current_admin)):
    existing = db.query(User).filter(User.username == user.username).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already exists"
        )
    
    new_user = User(
        username=user.username,
        password_hash=get_password_hash(user.password),
        role=user.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.get("/users")
async def list_users(db: Session = Depends(get_db), current_user: dict = Depends(get_current_admin)):
    users = db.query(User).order_by(User.id).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "role": u.role.value,
            "is_active": u.is_active,
            "created_at": u.created_at
        }
        for u in users
    ]


def init_default_users(db: Session):
    admin_user = db.query(User).filter(User.username == "admin").first()
    if not admin_user:
        admin_user = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
            role=UserRole.admin
        )
        db.add(admin_user)
    
    annotator_user = db.query(User).filter(User.username == "annotator").first()
    if not annotator_user:
        annotator_user = User(
            username="annotator",
            password_hash=get_password_hash("annotator123"),
            role=UserRole.annotator
        )
        db.add(annotator_user)
    
    reviewer_user = db.query(User).filter(User.username == "reviewer").first()
    if not reviewer_user:
        reviewer_user = User(
            username="reviewer",
            password_hash=get_password_hash("reviewer123"),
            role=UserRole.reviewer
        )
        db.add(reviewer_user)
    
    db.commit()
