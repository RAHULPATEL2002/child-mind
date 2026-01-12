"""
Custom permissions for role-based access control.
"""
from rest_framework import permissions
from core.models import User, Child


class IsChildOwner(permissions.BasePermission):
    """Permission to check if user is the child or parent of the child."""
    
    def has_object_permission(self, request, view, obj):
        if hasattr(obj, 'child'):
            child = obj.child
        elif isinstance(obj, Child):
            child = obj
        else:
            return False
        
        # Child can access their own data
        if request.user.role == User.Role.CHILD and child.user == request.user:
            return True
        
        # Parent can access their child's data
        if request.user.role == User.Role.PARENT and child.parent == request.user:
            return True
        
        # Educators and professionals with access
        if request.user.role in [User.Role.EDUCATOR, User.Role.PROFESSIONAL]:
            # Additional checks can be added here for educator/professional access
            return True
        
        # Admin can access everything
        if request.user.is_staff:
            return True
        
        return False


class IsParentOrChild(permissions.BasePermission):
    """Permission for parent or child access."""
    
    def has_permission(self, request, view):
        return request.user.role in [User.Role.PARENT, User.Role.CHILD]


class IsProfessional(permissions.BasePermission):
    """Permission for mental health professionals."""
    
    def has_permission(self, request, view):
        return request.user.role == User.Role.PROFESSIONAL or request.user.is_staff


class IsEducator(permissions.BasePermission):
    """Permission for educators."""
    
    def has_permission(self, request, view):
        return request.user.role == User.Role.EDUCATOR or request.user.is_staff






