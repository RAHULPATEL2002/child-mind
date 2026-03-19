"""
Custom permissions for role-based access control.
"""
from rest_framework import permissions
from core.models import User, Child, ProfessionalProfile, ParentProfessionalConnection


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
        
        # Approved professionals can access only explicitly connected children.
        if request.user.role == User.Role.PROFESSIONAL:
            profile = ProfessionalProfile.objects.filter(user=request.user).first()
            if not profile or not profile.is_approved or not profile.is_active:
                return False
            return ParentProfessionalConnection.objects.filter(
                professional=profile,
                child=child,
                status=ParentProfessionalConnection.Status.ACCEPTED
            ).exists()

        # Educator access is intentionally restricted by default.
        if request.user.role == User.Role.EDUCATOR:
            return False
        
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


class IsParent(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.role == User.Role.PARENT or request.user.is_staff


class IsChild(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.role == User.Role.CHILD or request.user.is_staff


class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)






