"""
Authentication Dependencies
Simple authentication service for contract management
"""

from typing import Optional
from fastapi import Depends, HTTPException, Header
from models.healthcare_contract import PyObjectId
import logging

logger = logging.getLogger(__name__)


class CurrentUser:
    """Simple user model for authentication context"""
    def __init__(self, user_id: str, username: str = "system"):
        self.id = PyObjectId(user_id) if user_id else None
        self.username = username


async def get_current_user(
    authorization: Optional[str] = Header(None, description="Bearer token for authentication")
) -> CurrentUser:
    """
    Get current authenticated user (simplified implementation)
    
    In a production system, this would:
    1. Validate JWT tokens
    2. Query user database
    3. Check permissions and roles
    4. Handle token refresh
    
    For now, we'll use a simple mock implementation.
    """
    
    # Mock implementation - in production, implement proper JWT validation
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ")[1]
        
        # Simple token validation (replace with JWT validation)
        if token == "test-user-token":
            return CurrentUser(
                user_id="64a7b1c3e4d5f6789a0b1c2d",
                username="test.user@hospital.com"
            )
        elif token == "admin-token":
            return CurrentUser(
                user_id="64a7b1c3e4d5f6789a0b1c2e", 
                username="admin@hospital.com"
            )
        else:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )
    
    # For development/testing - allow anonymous access with a default user
    logger.warning("⚠️ No authentication provided, using default system user")
    return CurrentUser(
        user_id="64a7b1c3e4d5f6789a0b1c2f",
        username="system.user"
    )


async def get_current_user_optional(
    authorization: Optional[str] = Header(None)
) -> Optional[CurrentUser]:
    """
    Get current user but allow anonymous access
    Returns None if no valid authentication is provided
    """
    try:
        return await get_current_user(authorization)
    except HTTPException:
        return None


def require_authentication(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """
    Dependency that requires valid authentication
    Use this for endpoints that must have an authenticated user
    """
    if not user or not user.id:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )
    return user


def optional_authentication(user: Optional[CurrentUser] = Depends(get_current_user_optional)) -> Optional[CurrentUser]:
    """
    Dependency that allows optional authentication
    Use this for endpoints that can work with or without authentication
    """
    return user
