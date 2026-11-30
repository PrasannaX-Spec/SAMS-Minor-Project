from rest_framework import status
from rest_framework.response import Response


def success_response(data=None, message='Operation successful', status_code=status.HTTP_200_OK):
    """Return standardized API success envelope."""
    return Response(
        {
            'success': True,
            'message': message,
            'data': data if data is not None else {},
        },
        status=status_code,
    )


def error_response(message='Operation failed', errors=None, status_code=status.HTTP_400_BAD_REQUEST):
    """Return standardized API error envelope."""
    payload = {
        'success': False,
        'message': message,
        'data': None,
    }
    if errors is not None:
        payload['errors'] = errors
    return Response(payload, status=status_code)
