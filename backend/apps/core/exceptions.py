from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import ProtectedError
from django.http import Http404
from rest_framework import status
from rest_framework.exceptions import (
    AuthenticationFailed,
    MethodNotAllowed,
    NotAuthenticated,
    NotFound,
    PermissionDenied,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.views import exception_handler
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


def _extract_error_message(detail, default_message: str) -> str:
    if isinstance(detail, dict):
        if 'detail' in detail:
            return str(detail['detail'])
        for value in detail.values():
            if isinstance(value, list) and value:
                return str(value[0])
            if isinstance(value, str):
                return value
        return default_message
    if isinstance(detail, list) and detail:
        return str(detail[0])
    if detail:
        return str(detail)
    return default_message


def custom_exception_handler(exc, context):
    """Convert DRF, JWT, Django validation, and integrity errors to standard envelope."""
    if isinstance(exc, TokenError) and not isinstance(exc, InvalidToken):
        exc = InvalidToken(str(exc))
    elif isinstance(exc, DjangoValidationError):
        detail = exc.message_dict if hasattr(exc, 'message_dict') else {'non_field_errors': exc.messages}
        exc = ValidationError(detail=detail)
    elif isinstance(exc, ProtectedError):
        return Response(
            {
                'success': False,
                'message': 'Record cannot be deleted because historical or dependent records exist. Deactivate it instead.',
                'data': None,
                'errors': {'detail': 'Referenced by protected records.'},
            },
            status=status.HTTP_409_CONFLICT,
        )

    response = exception_handler(exc, context)
    if response is None:
        return None

    default_message = 'Request could not be processed.'
    if isinstance(exc, (InvalidToken, TokenError)):
        default_message = 'Invalid or expired authentication token.'
    elif isinstance(exc, (AuthenticationFailed, NotAuthenticated)):
        default_message = 'Authentication credentials were missing or invalid.'
    elif isinstance(exc, PermissionDenied):
        default_message = 'You do not have permission to perform this action.'
    elif isinstance(exc, (NotFound, Http404)):
        default_message = 'Requested resource was not found.'
    elif isinstance(exc, MethodNotAllowed):
        default_message = 'HTTP method not allowed on this endpoint.'
    elif isinstance(exc, ValidationError):
        default_message = 'Validation error.'

    message = _extract_error_message(response.data, default_message)
    if isinstance(exc, ValidationError):
        message = 'Validation failed.'

    response.data = {
        'success': False,
        'message': message,
        'data': None,
        'errors': response.data,
    }
    return response
