# Django Jazzmin Admin UI Setup

Complete guide for the improved Django admin interface using django-jazzmin.

## Overview

Django Jazzmin provides a modern, professional admin interface for Django. This document describes the configuration and customization applied to the ChildMind project.

## Installation

### 1. Add to Requirements

Added to `backend/requirements.txt`:
```
django-jazzmin==2.6.0
```

### 2. Install Package

```bash
cd backend
pip install django-jazzmin==2.6.0
```

### 3. Add to INSTALLED_APPS

In `backend/childmind/settings.py`, `jazzmin` must be placed **before** `django.contrib.admin`:

```python
INSTALLED_APPS = [
    'jazzmin',  # Must be before django.contrib.admin
    'django.contrib.admin',
    ...
]
```

## Configuration

### JAZZMIN_SETTINGS

Located in `backend/childmind/settings.py`:

#### Site Branding
- **site_title**: "ChildMind Admin"
- **site_header**: "ChildMind"
- **site_brand**: "ChildMind"
- **welcome_sign**: "Welcome to ChildMind Administration"
- **copyright**: "ChildMind"

#### Navigation
- **search_model**: Quick search for User and Child models
- **topmenu_links**: Links in top navigation bar
- **usermenu_links**: Links in user dropdown menu
- **order_with_respect_to**: Custom sidebar ordering

#### Sidebar Configuration
- **show_sidebar**: True
- **navigation_expanded**: True (menus expanded by default)
- **icons**: Custom FontAwesome icons for each model
- **custom_links**: Additional links in sidebar

#### Custom Icons

Each model has a custom icon:
- User: `fas fa-user`
- Child: `fas fa-child`
- ProfessionalProfile: `fas fa-user-md`
- EmotionEntry: `fas fa-smile`
- Assessment: `fas fa-tasks`
- Alert: `fas fa-exclamation-triangle`
- Recommendation: `fas fa-lightbulb`
- ExpertArticle: `fas fa-book`
- Consultation: `fas fa-calendar-check`
- ForumPost: `fas fa-comments`
- ForumComment: `fas fa-comment`
- ActivityLog: `fas fa-history`

### JAZZMIN_UI_TWEAKS

UI customization settings:
- **sidebar_fixed**: True (fixed sidebar)
- **navbar**: "navbar-dark" (dark navbar)
- **sidebar**: "sidebar-dark-primary" (dark sidebar with primary color)
- **theme**: "default"

## Admin Improvements

### Enhanced List Displays

All admin classes have been improved with:

1. **Better Column Names**
   - Custom methods for displaying related object names
   - More descriptive column headers

2. **Performance Optimizations**
   - `list_select_related` for efficient database queries
   - Reduced N+1 query problems

3. **Better Filtering**
   - Additional filter fields
   - Date hierarchy for easy date-based filtering

4. **Improved Search**
   - More search fields
   - Related field searching

### Model-Specific Improvements

#### UserAdmin
- Added `get_full_name` method for full name display
- Enhanced search fields
- Added date hierarchy

#### ChildAdmin
- Added `get_child_name` method
- More filter options (gender, grade_level)
- Enhanced search fields
- Date hierarchy

#### EmotionEntryAdmin
- Added `get_child_name` method
- Added `context` to list display
- Enhanced filters (intensity)
- Optimized queries with `list_select_related`

#### AssessmentAdmin
- Added `get_child_name` method
- Enhanced search
- Optimized queries

#### AlertAdmin
- Added `get_child_name` method
- Enhanced search and filters
- Optimized queries

#### RecommendationAdmin
- Added `get_child_name` method
- Enhanced search
- Optimized queries

#### ConsultationAdmin
- Added `get_child_name` and `get_professional_name` methods
- Added `duration_minutes` to list display
- Enhanced search and filters
- Date hierarchy on `scheduled_at`

## Accessing the Admin

1. **Start the development server**:
   ```bash
   python manage.py runserver
   ```

2. **Navigate to admin**:
   ```
   http://127.0.0.1:8000/admin/
   ```

3. **Login** with superuser credentials

## Features

### Top Menu
- Home link
- API Docs link
- Direct links to User model
- Core app dropdown

### Sidebar
- Organized by app
- Custom icons for each model
- Expandable/collapsible sections
- Quick access to all models

### User Menu
- User profile
- Change password
- API Documentation link
- Logout

### Search
- Quick search bar in top navigation
- Searches User and Child models by default
- Model-specific search in list views

## Customization Options

### Adding Custom CSS/JS

In `JAZZMIN_SETTINGS`:
```python
"custom_css": "admin/css/custom_admin.css",
"custom_js": "admin/js/custom_admin.js",
```

### Changing Theme Colors

In `JAZZMIN_UI_TWEAKS`:
```python
"brand_colour": "navbar-primary",  # Options: navbar-primary, navbar-danger, etc.
"accent": "accent-primary",
"sidebar": "sidebar-dark-primary",  # Options: sidebar-dark-primary, sidebar-light-primary, etc.
```

### Adding Custom Links

In `JAZZMIN_SETTINGS`:
```python
"custom_links": {
    "core": [{
        "name": "Custom Link Name",
        "url": "/custom-url/",
        "icon": "fas fa-icon-name",
        "new_window": False,
    }]
}
```

## Benefits

1. **Professional Appearance**
   - Modern, clean interface
   - Better visual hierarchy
   - Improved readability

2. **Better Organization**
   - Custom sidebar ordering
   - Icon-based navigation
   - Grouped related models

3. **Improved Usability**
   - Quick search functionality
   - Better filtering options
   - Enhanced list displays

4. **Performance**
   - Optimized database queries
   - Efficient data loading
   - Reduced page load times

## Troubleshooting

### Admin Not Loading
- Ensure `jazzmin` is before `django.contrib.admin` in INSTALLED_APPS
- Run `python manage.py collectstatic` if using custom static files
- Check for import errors in settings.py

### Icons Not Showing
- Ensure FontAwesome is loading (use_google_fonts_cdn should be True)
- Check icon class names are correct
- Verify internet connection for CDN fonts

### Styles Not Applying
- Clear browser cache
- Run `python manage.py collectstatic`
- Check STATIC_URL and STATIC_ROOT settings

## Additional Resources

- [Django Jazzmin Documentation](https://django-jazzmin.readthedocs.io/)
- [FontAwesome Icons](https://fontawesome.com/icons)
- [Django Admin Customization](https://docs.djangoproject.com/en/stable/ref/contrib/admin/)

## Status

✅ **Complete** - Django Jazzmin is fully configured and all admin classes have been enhanced with better list displays, filtering, and search capabilities.






