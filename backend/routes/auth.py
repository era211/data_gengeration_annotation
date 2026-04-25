"""Authentication and authorization routes."""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
import uuid
import hashlib
import logging

from backend.database import get_db, User, UserRole


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])
session_store = {}

USE_BCRYPT = False
pwd_context = None

try:
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    USE_BCRYPT = True
    logger.info("Using bcrypt for password hashing")
except ImportError:
    logger.warning("passlib/bcrypt not installed, using simple SHA256 hash fallback")


def simple_hash(password: str) -> str:
    """Simple SHA256 hash fallback when bcrypt is not available."""
    salt = "annotation_system_salt_2024"
    to_hash = password + salt
    return hashlib.sha256(to_hash.encode('utf-8')).hexdigest()


def simple_verify(plain_password: str, hashed_password: str) -> bool:
    """Verify password using simple SHA256 hash."""
    return simple_hash(plain_password) == hashed_password


def get_password_hash(password: str) -> str:
    """Hash password using best available method."""
    global USE_BCRYPT
    if USE_BCRYPT and pwd_context:
        try:
            return pwd_context.hash(password)
        except Exception as e:
            logger.warning(f"bcrypt hash failed: {e}, falling back to SHA256")
            USE_BCRYPT = False
    return simple_hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against hash."""
    if USE_BCRYPT and pwd_context:
        try:
            if pwd_context.verify(plain_password, hashed_password):
                return True
        except Exception as e:
            logger.warning(f"bcrypt verify failed: {e}, trying SHA256")
    return simple_verify(plain_password, hashed_password)


def get_user(db: Session, username: str) -> Optional[User]:
    return db.query(User).filter(User.username == username, User.is_active == True).first()


def authenticate_user(db: Session, username: str, password: str) -> Optional[User]:
    user = get_user(db, username)
    if not user:
        logger.info(f"Authentication failed: user '{username}' not found")
        return None
    if not verify_password(password, user.password_hash):
        logger.info(f"Authentication failed: invalid password for user '{username}'")
        return None
    logger.info(f"Authentication successful for user '{username}'")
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
    if user["role"] not in [
        UserRole.first_reviewer.value, 
        UserRole.second_reviewer.value, 
        UserRole.admin.value
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Reviewer role required"
        )
    return user


def get_current_first_reviewer(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] not in [UserRole.first_reviewer.value, UserRole.admin.value]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="First reviewer role required"
        )
    return user


def get_current_second_reviewer(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] not in [UserRole.second_reviewer.value, UserRole.admin.value]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Second reviewer role required"
        )
    return user


def get_current_admin(user: dict = Depends(get_current_user)) -> dict:
    if user["role"] != UserRole.admin.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin role required"
        )
    return user


def can_review_level(user_role: str, review_level: str) -> bool:
    """
    Check if a user can review at a specific level.
    - admin can review at any level
    - first_reviewer can only review at first_review level
    - second_reviewer can only review at second_review level
    - reviewer (通用审核员) has no default review level access - needs explicit assignment
    """
    if user_role == UserRole.admin.value:
        return True
    if user_role == UserRole.first_reviewer.value and review_level == "first_review":
        return True
    if user_role == UserRole.second_reviewer.value and review_level == "second_review":
        return True
    if user_role == UserRole.reviewer.value:
        return False
    return False


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool


class UserCreate(BaseModel):
    username: str
    password: str
    role: UserRole = UserRole.annotator


class RegisterRequest(BaseModel):
    username: str
    password: str
    confirmPassword: str
    role: UserRole = UserRole.annotator


@router.post("/register")
async def register(request: RegisterRequest, db: Session = Depends(get_db)):
    if request.username.strip() == "":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户名不能为空"
        )
    
    if len(request.username) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户名至少需要3个字符"
        )
    
    if request.password != request.confirmPassword:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="两次密码输入不一致"
        )
    
    if len(request.password) < 4:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="密码至少需要4个字符"
        )
    
    existing = db.query(User).filter(User.username == request.username).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="用户名已存在"
        )
    
    new_user = User(
        username=request.username,
        password_hash=get_password_hash(request.password),
        role=request.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    logger.info(f"New user registered: {request.username}, role: {request.role.value}")
    
    return {
        "success": True,
        "message": "注册成功，请登录",
        "user": {
            "id": new_user.id,
            "username": new_user.username,
            "role": new_user.role.value
        }
    }


@router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    logger.info(f"Login attempt for user: {form_data.username}")
    
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户名或密码错误"
        )
    
    session_id = create_session(user)
    logger.info(f"Login successful for user: {form_data.username}, role: {user.role.value}")
    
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
            detail="用户名已存在"
        )
    
    new_user = User(
        username=user.username,
        password_hash=get_password_hash(user.password),
        role=user.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    logger.info(f"New user created: {user.username}, role: {user.role.value}")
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


class UserUpdate(BaseModel):
    password: Optional[str] = None
    confirmPassword: Optional[str] = None
    role: Optional[UserRole] = None


@router.put("/users/{user_id}")
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    if user_data.password is not None:
        if len(user_data.password) < 4:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="密码至少需要4个字符"
            )
        if user_data.confirmPassword != user_data.password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="两次密码输入不一致"
            )
        user.password_hash = get_password_hash(user_data.password)
    
    if user_data.role is not None:
        user.role = user_data.role
    
    db.commit()
    db.refresh(user)
    
    logger.info(f"User updated: {user.username}, role: {user.role.value}")
    
    return {
        "id": user.id,
        "username": user.username,
        "role": user.role.value,
        "is_active": user.is_active,
        "created_at": user.created_at
    }


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_admin)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="用户不存在"
        )
    
    if user.username == "admin":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无法删除默认管理员账号"
        )
    
    username = user.username
    db.delete(user)
    db.commit()
    
    logger.info(f"User deleted: {username}")
    
    return {"message": f"用户 {username} 已删除"}


def init_default_users(db: Session):
    """Initialize default users if they don't exist."""
    logger.info("Checking default users...")
    
    default_users = [
        ("admin", "admin123", UserRole.admin),
        ("annotator", "annotator123", UserRole.annotator),
        ("reviewer", "reviewer123", UserRole.reviewer),
        ("first_reviewer", "first123", UserRole.first_reviewer),
        ("second_reviewer", "second123", UserRole.second_reviewer),
    ]
    
    for username, password, role in default_users:
        existing = db.query(User).filter(User.username == username).first()
        if not existing:
            password_hash = get_password_hash(password)
            new_user = User(
                username=username,
                password_hash=password_hash,
                role=role
            )
            db.add(new_user)
            logger.info(f"Created default user: {username} (role: {role.value})")
        else:
            logger.info(f"Default user already exists: {username}, updating password...")
            existing.password_hash = get_password_hash(password)
            existing.role = role
            logger.info(f"Updated user: {username}")
    
    db.commit()
    logger.info("Default users initialization complete")


@router.get("/debug/users")
async def debug_users(db: Session = Depends(get_db)):
    """Debug endpoint to list all users (for development only)."""
    users = db.query(User).all()
    return {
        "count": len(users),
        "users": [
            {
                "id": u.id,
                "username": u.username,
                "role": u.role.value,
                "is_active": u.is_active,
                "password_hash_preview": u.password_hash[:20] + "..." if u.password_hash else None
            }
            for u in users
        ]
    }


@router.post("/debug/reset-users")
async def reset_users(db: Session = Depends(get_db)):
    """Reset all users to default (for development only)."""
    db.query(User).delete()
    
    default_users = [
        ("admin", "admin123", UserRole.admin),
        ("annotator", "annotator123", UserRole.annotator),
        ("reviewer", "reviewer123", UserRole.reviewer),
    ]
    
    for username, password, role in default_users:
        new_user = User(
            username=username,
            password_hash=get_password_hash(password),
            role=role
        )
        db.add(new_user)
    
    db.commit()
    
    return {
        "message": "Users reset to default",
        "users": [
            {"username": u[0], "password": u[1], "role": u[2].value}
            for u in default_users
        ]
    }
